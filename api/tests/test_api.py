import asyncio
import json
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

from app import geocode, limit, main
from app.adapter import NM_KM, bearing_deg, distance_km, eligible, parse
from app.main import app
from app.routes import Routes, plausible
from app.source import PROVIDERS, Source

LAT, LON, NOW = 39.47, -0.38, 1_798_542_381.0


def plane(hex_id="aaaaaa", dlat=0.02, **extra):
    return {"hex": hex_id, "flight": "IBE123  ", "r": "EC-XXX", "t": "A320", "lat": LAT + dlat, "lon": LON,
            "seen_pos": 1.0, "alt_baro": 12000, "gs": 300.0, "baro_rate": -900, **extra}


SAMPLE = [
    plane("aaaaaa"),
    plane("bbbbbb", 0.01, alt_baro="ground"),
    plane("cccccc", 0.001, t="TWR", category="C3", flight="TWR"),
]


class Provider:
    """Fuente de mentira, con relojes que la prueba adelanta."""

    def __init__(self, records=SAMPLE, status=200):
        self.records, self.status, self.calls, self.elapsed, self.headers = records, status, [], 0.0, {}

    def handler(self, request):
        self.calls.append(request.url.path)
        return httpx.Response(self.status, json={"ac": self.records, "now": NOW * 1000}, headers=self.headers)

    def source(self, provider="adsblol"):
        client = httpx.AsyncClient(base_url="https://provider.test", transport=httpx.MockTransport(self.handler))
        return Source(client, 15, PROVIDERS[provider], clock=lambda: NOW + self.elapsed, monotonic=lambda: self.elapsed)


@pytest.fixture(autouse=True)
def fresh_limit(monkeypatch):
    monkeypatch.setattr(main, "limiter", limit.Limiter())


@pytest.fixture
def call():
    with TestClient(app) as client:
        def run(provider, **params):
            if not hasattr(provider, "bound"):
                provider.bound = provider.source()
            app.state.source = provider.bound
            app.state.routes = getattr(provider, "routes", None)
            return client.get("/api/aircraft/nearby", params={"lat": LAT, "lon": LON, "radius_nm": 10, **params})
        yield run


def test_only_the_airborne_aircraft_with_units(call):
    response = call(Provider())
    body = response.json()
    assert response.headers["cache-control"] == "no-store"
    assert [a["icao"] for a in body["aircraft"]] == ["aaaaaa"]
    first = body["aircraft"][0]
    assert first["callsign"] == "IBE123"
    assert first["distance_km"] == pytest.approx(2.22, abs=0.01)
    assert (first["altitude_ft"], first["speed_kmh"], first["vertical"]) == (12000, 556, "descending")


def test_sorted_by_distance_with_icao_as_tiebreak(call):
    records = [plane("ffffff", 0.05), plane("eeeeee", 0.02), plane("dddddd", 0.02)]
    assert [a["icao"] for a in call(Provider(records)).json()["aircraft"]] == ["dddddd", "eeeeee", "ffffff"]


def test_radius_is_measured_from_the_exact_centre():
    _, contacts = parse({"ac": [plane(dlat=0.1)], "now": NOW * 1000}, NOW)
    edge = distance_km(LAT, LON, LAT + 0.1, LON) / NM_KM
    assert eligible(contacts, LAT, LON, edge + 0.001, 0)
    assert not eligible(contacts, LAT, LON, edge - 0.001, 0)
    assert eligible(contacts, LAT + 0.01, LON, edge - 0.5, 0)


def test_position_expires_also_from_cache(call):
    provider = Provider([plane(seen_pos=20.0)])
    assert call(provider).json()["aircraft"]
    provider.elapsed = 11
    assert call(provider).json()["aircraft"] == []
    assert len(provider.calls) == 1


def test_provider_delay_counts_as_age():
    _, contacts = parse({"ac": [plane(seen_pos=10.0)], "now": NOW * 1000}, NOW + 25)
    assert eligible(contacts, LAT, LON, 10, 0) == []


def test_empty_and_failure_are_different(call):
    empty = call(Provider([]))
    assert (empty.status_code, empty.json()["aircraft"]) == (200, [])
    for status in (429, 500):
        failed = call(Provider(status=status))
        assert (failed.status_code, failed.json()) == (502, {"error": "provider_unavailable"})
        assert failed.headers["cache-control"] == "no-store"


def test_failure_is_not_retried_inside_the_window(call):
    provider = Provider(status=429)
    call(provider)
    call(provider)
    assert len(provider.calls) == 1


def test_quota_exhausted_waits_for_retry_after(call):
    provider = Provider(status=429)
    provider.headers = {"retry-after": "600"}
    call(provider)
    provider.elapsed = 599
    assert call(provider).status_code == 502
    assert len(provider.calls) == 1
    provider.elapsed = 600
    call(provider)
    assert len(provider.calls) == 2


def test_429_also_stops_other_places(call):
    provider = Provider(status=429)
    provider.headers = {"retry-after": "600"}
    call(provider)
    assert call(provider, lat=40).status_code == 502
    assert len(provider.calls) == 1
    provider.elapsed = 600
    call(provider, lat=40)
    assert len(provider.calls) == 2


def test_rejected_requests_do_not_push_the_queue_back():
    provider = Provider()
    source = provider.source("adsbfi")
    source._free_at = 6.0

    async def scenario():
        for _ in range(3):
            with pytest.raises(Exception):
                await source.snapshot(LAT, LON, 10)
            source._cache.clear()

    asyncio.run(scenario())
    assert source._free_at == 6.0 and not provider.calls


@pytest.mark.parametrize("params", [{"lat": 91}, {"lon": -181}, {"radius_nm": 7}, {"lat": "nan"}, {"lat": "x"}])
def test_invalid_query(call, params):
    provider = Provider()
    response = call(provider, **params)
    assert response.status_code == 422
    assert not provider.calls


def test_concurrent_requests_share_one_upstream_call():
    async def scenario():
        provider = Provider()
        source = provider.source()
        await asyncio.gather(source.snapshot(39.4704, -0.3796, 10), source.snapshot(39.4696, -0.3804, 10))
        assert provider.calls == ["/v2/point/39.47/-0.38/11"]
        provider.elapsed = 15
        await source.snapshot(LAT, LON, 10)
        assert len(provider.calls) == 2

    asyncio.run(scenario())


def test_adsbfi_path_and_pacing():
    async def scenario():
        provider = Provider()
        source = provider.source("adsbfi")
        loop = asyncio.get_running_loop()
        started = loop.time()
        await asyncio.gather(source.snapshot(LAT, LON, 10), source.snapshot(40.0, LON, 10))
        assert provider.calls[0] == "/v3/lat/39.47/lon/-0.38/dist/11"
        assert loop.time() - started >= 1

    asyncio.run(scenario())


@pytest.mark.parametrize("name", ["adsb-sample-40nm.json", "adsbfi-sample-40nm.json"])
def test_sample_response(name):
    payload = json.loads((Path(__file__).parent / "fixtures" / name).read_text())
    captured, contacts = parse(payload, payload["now"] / 1000)
    found = eligible(contacts, LAT, LON, 40, 0)
    assert captured == payload["now"] / 1000
    assert found and found == sorted(found, key=lambda a: a["distance_km"])


AIRPORTS = {"VIE": (48.11, 16.57), "VLC": (39.49, -0.48), "FAO": (37.01, -7.97), "STN": (51.89, 0.24)}


def airport(code):
    return {"iata_code": code, "icao_code": "XXXX", "municipality": code.title(), "name": code,
            "latitude": AIRPORTS[code][0], "longitude": AIRPORTS[code][1]}


def routes_client(pairs, calls):
    def handler(request):
        calls.append(request.url.path)
        pair = pairs.get(request.url.path.rsplit("/", 1)[1])
        if pair is None:
            return httpx.Response(404, json={"response": "unknown callsign"})
        return httpx.Response(200, json={"response": {"flightroute": {"origin": airport(pair[0]), "destination": airport(pair[1])}}})

    return Routes(httpx.AsyncClient(base_url="https://routes.test/v0", transport=httpx.MockTransport(handler)))


def test_route_only_when_it_fits_the_position(call):
    calls = []
    provider = Provider([plane("aaaaaa", flight="AUA431"), plane("bbbbbb", 0.03, flight="RYR1ZH"),
                         plane("cccccc", 0.04, flight="ECABC")])
    provider.routes = routes_client({"AUA431": ("VIE", "VLC"), "RYR1ZH": ("FAO", "STN")}, calls)
    first, second, third = call(provider).json()["aircraft"]
    assert first["route"] == {"origin": {"code": "VIE", "city": "Vie"}, "destination": {"code": "VLC", "city": "Vlc"}}
    assert second["route"] is None and third["route"] is None and first["lat"] == LAT + 0.02
    call(provider)
    assert sorted(calls) == ["/v0/callsign/AUA431", "/v0/callsign/RYR1ZH"]


def test_route_failure_does_not_break_the_answer(call):
    provider = Provider()
    client = httpx.AsyncClient(base_url="https://routes.test", transport=httpx.MockTransport(lambda r: httpx.Response(500)))
    provider.routes = Routes(client)
    assert call(provider).json()["aircraft"][0]["route"] is None


def test_plausible_route():
    def point(code):
        return {"lat": AIRPORTS[code][0], "lon": AIRPORTS[code][1]}

    assert plausible({"origin": point("VIE"), "destination": point("VLC")}, LAT, LON)
    assert not plausible({"origin": point("FAO"), "destination": point("STN")}, LAT, LON)


def test_bearing_is_from_the_observer_and_track_is_the_heading(call):
    record = plane(track=180.4, desc="BOEING 737-800", category="A3")
    record.update(lat=LAT, lon=LON + 0.05)
    first = call(Provider([record])).json()["aircraft"][0]
    assert (first["bearing_deg"], first["track_deg"]) == (90, 180)
    assert (first["model_name"], first["category"]) == ("BOEING 737-800", "A3")
    assert [bearing_deg(0, 0, *p) for p in [(1, 0), (0, 1), (-1, 0), (0, -1)]] == [0, 90, 180, 270]


def test_airline_name_is_kept_even_when_the_route_is_discarded(call):
    def handler(request):
        return httpx.Response(200, json={"response": {"flightroute": {
            "airline": {"name": "Ryanair"}, "origin": airport("FAO"), "destination": airport("STN")}}})

    provider = Provider([plane(flight="RYR1ZH")])
    provider.routes = Routes(httpx.AsyncClient(base_url="https://routes.test", transport=httpx.MockTransport(handler)))
    first = call(provider).json()["aircraft"][0]
    assert (first["airline"], first["route"]) == ("Ryanair", None)


def geocoder(handler, clock=None):
    client = httpx.AsyncClient(base_url="https://maps.test", transport=httpx.MockTransport(handler))
    return geocode.Geocoder(client, **({"monotonic": clock} if clock else {}))


def test_place_name_is_rounded_cached_and_paced():
    calls = []

    def handler(request):
        calls.append(dict(request.url.params))
        return httpx.Response(200, json={"address": {"city": "Comunidad", "village": "Valencia"}})

    async def run():
        maps = geocoder(handler)
        assert await maps.name(39.4704, -0.3801) == "Valencia"
        assert await maps.name(39.4696, -0.3799) == "Valencia"

    asyncio.run(run())
    assert len(calls) == 1 and calls[0]["lat"] == "39.47" and calls[0]["lon"] == "-0.38"


def test_search_results_and_failure():
    def handler(request):
        if "nada" in request.url.params["q"]:
            return httpx.Response(429)
        return httpx.Response(200, json=[{"name": "Valencia", "display_name": "Valencia, Comunidad Valenciana, España", "lat": "39.47", "lon": "-0.38"}, {}])

    async def run():
        maps = geocoder(handler)
        assert await maps.search("Valencia") == [{"name": "Valencia", "detail": "Comunidad Valenciana, España", "lat": 39.47, "lon": -0.38}]
        with pytest.raises(geocode.GeocodeError):
            await maps.search("nada")

    asyncio.run(run())


def test_wide_radius_is_accepted(call):
    assert call(Provider(), radius_nm=50).status_code == 200


def test_limit_is_per_client_and_refills():
    now = [0.0]
    limiter = limit.Limiter({"aircraft": 2}, monotonic=lambda: now[0])
    assert [limiter.wait_s("aircraft", "203.0.113.5") for _ in range(2)] == [0, 0]
    assert limiter.wait_s("aircraft", "203.0.113.5") > 0
    assert limiter.wait_s("aircraft", "203.0.113.6") == 0
    now[0] = 31.0
    assert limiter.wait_s("aircraft", "203.0.113.5") == 0
    assert limit.client_key("2001:db8::1") == limit.client_key("2001:db8::ffff")


def test_too_many_requests_answer(call, monkeypatch):
    monkeypatch.setattr(main, "limiter", limit.Limiter({"aircraft": 1, "place": 1}))
    provider = Provider()
    assert call(provider).status_code == 200
    blocked = call(provider)
    assert blocked.status_code == 429 and int(blocked.headers["retry-after"]) > 0
    assert blocked.headers["cache-control"] == "no-store"


def test_geocoder_pauses_after_being_blocked():
    now, calls = [0.0], []

    def handler(request):
        calls.append(1)
        return httpx.Response(429)

    async def run():
        maps = geocoder(handler, clock=lambda: now[0])
        for text in ("uno", "dos"):
            with pytest.raises(geocode.GeocodeError):
                await maps.search(text)

    asyncio.run(run())
    assert len(calls) == 1


def test_vertical_speed_with_geometric_fallback(call):
    records = [plane("aaaaaa", baro_rate=-900), plane("bbbbbb", 0.03, baro_rate=None, geom_rate=1280),
               plane("cccccc", 0.04, baro_rate=None)]
    found = eligible(parse({"ac": records, "now": NOW * 1000}, NOW)[1], LAT, LON, 10, 0)
    assert [a["vertical_fpm"] for a in found] == [-900, 1280, None]
