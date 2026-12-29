"""Ruta probable según el indicativo (adsbdb). ADS-B no la transmite: es una consulta aparte y puede fallar.

Los datos de rutas son de David J. Taylor y Jim Mason: solo en memoria, sin copiarlos a ningún sitio.
"""

import asyncio
import logging
import re
import time
from collections import OrderedDict

import httpx

from .adapter import distance_km

BASE_URL = "https://api.adsbdb.com/v0"
MAX_KEYS = 500
KNOWN_S, ERROR_S = 6 * 3600, 300
AIRLINE_CALLSIGN = re.compile(r"[A-Z]{3}\d[A-Z0-9]*")
log = logging.getLogger("cielo")


def _airport(raw: dict) -> dict:
    return {"code": str(raw["iata_code"] or raw["icao_code"]), "city": str(raw["municipality"] or raw["name"]),
            "lat": float(raw["latitude"]), "lon": float(raw["longitude"])}


def _flight(raw: dict) -> dict:
    """Aerolínea y ruta; cada una puede faltar."""
    airline = (raw.get("airline") or {}).get("name")
    try:
        route = {"origin": _airport(raw["origin"]), "destination": _airport(raw["destination"])}
    except (KeyError, TypeError, ValueError):
        route = None
    return {"airline": str(airline) if airline else None, "route": route}


def plausible(route: dict, lat: float, lon: float) -> bool:
    """Descarta rutas desfasadas: el avión tiene que estar cerca del trayecto."""
    origin, destination = route["origin"], route["destination"]
    total = distance_km(origin["lat"], origin["lon"], destination["lat"], destination["lon"])
    via = (distance_km(origin["lat"], origin["lon"], lat, lon)
           + distance_km(lat, lon, destination["lat"], destination["lon"]))
    return via - total <= max(80.0, total * 0.08)


class Routes:
    def __init__(self, client: httpx.AsyncClient, wait_s: float = 1.5, monotonic=time.monotonic):
        self.client, self.wait_s, self.monotonic = client, wait_s, monotonic
        self._cache: OrderedDict[str, tuple[float, dict | None]] = OrderedDict()
        self._pending: dict[str, asyncio.Task] = {}

    async def lookup(self, callsigns: list[str]) -> dict[str, dict]:
        """Lo conocido de cada indicativo. Lo que tarde más de `wait_s` llegará en el siguiente refresco."""
        now = self.monotonic()
        for callsign in callsigns:
            if not AIRLINE_CALLSIGN.fullmatch(callsign) or callsign in self._pending:
                continue
            if callsign not in self._cache or now >= self._cache[callsign][0]:
                self._pending[callsign] = asyncio.create_task(self._fetch(callsign))
        waiting = [self._pending[c] for c in callsigns if c in self._pending]
        if waiting:
            await asyncio.wait(waiting, timeout=self.wait_s)
        return {c: self._cache[c][1] for c in callsigns if c in self._cache and self._cache[c][1]}

    async def _fetch(self, callsign: str) -> None:
        flight, ttl = None, KNOWN_S
        try:
            response = await self.client.get(f"/callsign/{callsign}")
            if response.status_code != 404:
                response.raise_for_status()
                flight = _flight(response.json()["response"]["flightroute"])
        except (httpx.HTTPError, ValueError, KeyError, TypeError) as error:
            log.warning("Sin ruta: %s", type(error).__name__)
            ttl = ERROR_S
        finally:
            self._pending.pop(callsign, None)
        self._cache[callsign] = (self.monotonic() + ttl, flight)
        while len(self._cache) > MAX_KEYS:
            self._cache.popitem(last=False)
