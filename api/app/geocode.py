"""Nombres de lugar con Nominatim (OpenStreetMap).

Su política pide como máximo una petición por segundo, identificar la aplicación, guardar las respuestas y no
autocompletar: por eso pasa todo por aquí. https://operations.osmfoundation.org/policies/nominatim/
"""

import asyncio
import logging
import time
from collections import OrderedDict

import httpx

BASE_URL = "https://nominatim.openstreetmap.org"
USER_AGENT = "cielo-cerca/1.1"
MAX_KEYS = 500
SPACING_S = 1.05
ERROR_WAIT_S, BLOCKED_WAIT_S = 30, 300
# De lo más concreto a lo más general: el nombre que diría quien vive allí.
PLACE_KEYS = ("village", "town", "city", "municipality", "suburb", "county")
log = logging.getLogger("cielo")


class GeocodeError(Exception):
    pass


class Geocoder:
    def __init__(self, client: httpx.AsyncClient, monotonic=time.monotonic):
        self.client, self.monotonic = client, monotonic
        self._cache: OrderedDict[tuple, object] = OrderedDict()
        self._free_at = 0.0

    async def name(self, lat: float, lon: float) -> str | None:
        """Municipio de un punto. Se consulta con dos decimales: alrededor de un kilómetro."""
        params = {"lat": f"{lat:.2f}", "lon": f"{lon:.2f}", "zoom": "13"}
        return await self._get("/reverse", params, lambda body: _name(body.get("address") or {}))

    async def search(self, text: str) -> list[dict]:
        params = {"q": " ".join(text.split()).lower(), "limit": "5"}
        return await self._get("/search", params, lambda body: [p for p in map(_place, body) if p])

    async def _get(self, path: str, params: dict, read):
        key = (path, *params.values())
        if key in self._cache:
            return self._cache[key]
        now = self.monotonic()
        wait = max(0.0, self._free_at - now)
        if wait > 5:
            raise GeocodeError
        self._free_at = now + wait + SPACING_S
        await asyncio.sleep(wait)
        try:
            response = await self.client.get(path, params={**params, "format": "jsonv2", "addressdetails": "1"})
            response.raise_for_status()
            value = read(response.json())
        except (httpx.HTTPError, ValueError, KeyError, TypeError, AttributeError) as error:
            # Sin el texto de la excepción: lleva la ubicación o la búsqueda en la URL.
            status = getattr(getattr(error, "response", None), "status_code", None)
            log.warning("Fallo de Nominatim: %s %s", type(error).__name__, status or "")
            # Insistir tras un fallo o un bloqueo solo lo alarga.
            pause = BLOCKED_WAIT_S if status in (403, 429) else ERROR_WAIT_S
            self._free_at = max(self._free_at, self.monotonic() + pause)
            raise GeocodeError from None
        self._cache[key] = value
        while len(self._cache) > MAX_KEYS:
            self._cache.popitem(last=False)
        return value


def _name(address: dict) -> str | None:
    return next((str(address[key]) for key in PLACE_KEYS if address.get(key)), None)


def _place(raw: dict) -> dict | None:
    try:
        full = str(raw["display_name"])
        name = str(raw.get("name") or full.split(",")[0])
        detail = ", ".join(part.strip() for part in full.split(",")[1:])
        return {"name": name, "detail": detail, "lat": float(raw["lat"]), "lon": float(raw["lon"])}
    except (KeyError, TypeError, ValueError):
        return None
