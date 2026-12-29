import logging
import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from enum import IntEnum
from typing import Literal

import httpx
from fastapi import FastAPI, Query, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from . import geocode, limit, routes as routing
from .adapter import eligible
from .source import PROVIDERS, ProviderError, Source

REFRESH_SECONDS = int(os.environ.get("REFRESH_SECONDS", "15"))
ROUTES_ON = os.environ.get("ROUTES", "1") != "0"
GEOCODING_ON = os.environ.get("GEOCODING", "1") != "0"
ROUTED = 9  # El destacado y las ocho filas del modo Compact.
PROVIDER = PROVIDERS[os.environ.get("ADSB_PROVIDER", "adsbfi")]
logging.getLogger("httpx").setLevel(logging.WARNING)


class Radius(IntEnum):
    near = 5
    default = 10
    far = 20
    widest = 50


class Airport(BaseModel):
    code: str
    city: str


class Route(BaseModel):
    origin: Airport
    destination: Airport


class Aircraft(BaseModel):
    icao: str
    callsign: str | None
    registration: str | None
    model: str | None
    model_name: str | None = None
    category: str | None = None
    bearing_deg: int
    track_deg: int | None = None
    airline: str | None = None
    lat: float  # Posición del avión, para el mapa.
    lon: float
    distance_km: float
    altitude_ft: int | None
    speed_kmh: int | None
    vertical: Literal["climbing", "descending", "level"] | None
    vertical_fpm: int | None = None
    position_time: str
    route: Route | None = None


class Attribution(BaseModel):
    name: str
    url: str


class Nearby(BaseModel):
    source: Attribution
    captured_at: str
    age_s: float
    refresh_s: int
    aircraft: list[Aircraft]


@asynccontextmanager
async def lifespan(app: FastAPI):
    headers = {"User-Agent": "cielo-cerca/0.1"}
    if (key := os.environ.get("ADSB_API_KEY")) and PROVIDER.name == "adsb.lol":
        headers["x-api-key"] = key
    async with httpx.AsyncClient(base_url=PROVIDER.base_url, timeout=8, headers=headers) as client:
        app.state.source = Source(client, REFRESH_SECONDS, PROVIDER)
        async with httpx.AsyncClient(base_url=routing.BASE_URL, timeout=8, headers={"User-Agent": "cielo-cerca/0.1"}) as other:
            app.state.routes = routing.Routes(other) if ROUTES_ON else None
            agent = {"User-Agent": geocode.USER_AGENT, "Accept-Language": "es"}
            async with httpx.AsyncClient(base_url=geocode.BASE_URL, timeout=8, headers=agent) as maps:
                app.state.geocoder = geocode.Geocoder(maps) if GEOCODING_ON else None
                yield


app = FastAPI(title="Cielo cerca", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


limiter = limit.Limiter()


@app.middleware("http")
async def limit_and_no_store(request: Request, call_next):
    # X-Client-IP lo pone Caddy y sobrescribe lo que mande el navegador; la API no está publicada.
    address = request.headers.get("x-client-ip") or (request.client.host if request.client else "")
    group = "place" if request.url.path.startswith("/api/place") else "aircraft"
    wait = limiter.wait_s(group, address)
    if wait:
        response = JSONResponse({"error": "too_many_requests"}, status_code=429, headers={"Retry-After": str(wait)})
    else:
        response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/api/aircraft/nearby", response_model=Nearby)
async def nearby(
    request: Request,
    radius_nm: Radius,
    lat: float = Query(ge=-90, le=90),
    lon: float = Query(ge=-180, le=180),
):
    source: Source = request.app.state.source
    try:
        snapshot = await source.snapshot(lat, lon, int(radius_nm))
    except ProviderError:
        return JSONResponse({"error": "provider_unavailable"}, status_code=502)
    elapsed = source.monotonic() - snapshot.fetched_mono
    aircraft = eligible(snapshot.contacts, lat, lon, int(radius_nm), elapsed)
    if request.app.state.routes:
        # A la base de rutas solo llega el indicativo, nunca la ubicación consultada.
        found = await request.app.state.routes.lookup([a["callsign"] for a in aircraft[:ROUTED] if a["callsign"]])
        for plane in aircraft:
            flight = found.get(plane["callsign"])
            if flight:
                plane["airline"] = flight["airline"]
                if flight["route"] and routing.plausible(flight["route"], plane["lat"], plane["lon"]):
                    plane["route"] = flight["route"]
    return Nearby(
        source=Attribution(name=source.provider.name, url=source.provider.home),
        captured_at=datetime.fromtimestamp(snapshot.captured, timezone.utc).isoformat().replace("+00:00", "Z"),
        age_s=round(max(0.0, source.clock() - snapshot.captured), 1),
        refresh_s=REFRESH_SECONDS,
        aircraft=aircraft,
    )


class Place(BaseModel):
    name: str
    detail: str
    lat: float
    lon: float


class PlaceName(BaseModel):
    name: str | None


class Places(BaseModel):
    results: list[Place]


def _unavailable():
    return JSONResponse({"error": "geocoder_unavailable"}, status_code=502)


@app.get("/api/place", response_model=PlaceName)
async def place(request: Request, lat: float = Query(ge=-90, le=90), lon: float = Query(ge=-180, le=180)):
    geocoder = request.app.state.geocoder
    try:
        return PlaceName(name=await geocoder.name(lat, lon) if geocoder else None)
    except geocode.GeocodeError:
        return _unavailable()


@app.get("/api/place/search", response_model=Places)
async def search(request: Request, q: str = Query(min_length=3, max_length=80)):
    geocoder = request.app.state.geocoder
    try:
        return Places(results=await geocoder.search(q) if geocoder else [])
    except geocode.GeocodeError:
        return _unavailable()
