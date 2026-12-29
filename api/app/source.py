"""Consulta la fuente ADS-B con caché acotada: una sola petición por clave y ventana, también si falla."""

import asyncio
import logging
import time
from collections import OrderedDict
from dataclasses import dataclass

import httpx

from .adapter import Contact, parse



@dataclass(frozen=True)
class Provider:
    name: str
    home: str
    base_url: str
    path: str
    spacing_s: float = 0  # Separación mínima entre peticiones a la fuente.


PROVIDERS = {
    # 1 petición por segundo, sin clave. Solo uso personal y no comercial, citando con enlace.
    "adsbfi": Provider("adsb.fi", "https://adsb.fi", "https://opendata.adsb.fi/api",
                       "/v3/lat/{lat:.2f}/lon/{lon:.2f}/dist/{radius}", spacing_s=1.05),
    # ODbL, 500 peticiones al día sin clave.
    "adsblol": Provider("adsb.lol", "https://adsb.lol", "https://api.adsb.lol", "/v2/point/{lat:.2f}/{lon:.2f}/{radius}"),
}
MAX_KEYS = 256
log = logging.getLogger("cielo")


class ProviderError(Exception):
    def __init__(self, retry_after_s: float = 0):
        super().__init__()
        self.retry_after_s = retry_after_s


def _retry_after(response) -> float:
    try:
        return min(max(float(response.headers["retry-after"]), 0), 3600)
    except (AttributeError, KeyError, ValueError):
        return 0


@dataclass(frozen=True)
class Snapshot:
    captured: float
    contacts: list[Contact]
    fetched_mono: float


class Source:
    def __init__(self, client: httpx.AsyncClient, ttl_s: float, provider: Provider = PROVIDERS["adsbfi"],
                 clock=time.time, monotonic=time.monotonic):
        self.client, self.ttl_s, self.clock, self.monotonic = client, ttl_s, clock, monotonic
        self.provider = provider
        self._free_at = 0.0
        self._cache: OrderedDict[tuple, tuple[float, asyncio.Task]] = OrderedDict()

    async def snapshot(self, lat: float, lon: float, radius_nm: int) -> Snapshot:
        key = (round(lat, 2), round(lon, 2), radius_nm)
        entry = self._cache.get(key)
        if entry is None or (entry[1].done() and self.monotonic() >= self._expires(*entry)):
            entry = (self.monotonic(), asyncio.create_task(self._fetch(*key)))
            self._cache[key] = entry
            while len(self._cache) > MAX_KEYS:
                self._cache.popitem(last=False)
        # Si un cliente se desconecta, la consulta sigue para los demás.
        return await asyncio.shield(entry[1])

    def _expires(self, started: float, task: asyncio.Task) -> float:
        error = task.exception()
        wait = max(self.ttl_s, getattr(error, "retry_after_s", 0))
        return started + wait

    async def _fetch(self, lat: float, lon: float, radius_nm: int) -> Snapshot:
        now = self.monotonic()
        wait = max(0.0, self._free_at - now)
        if wait > 5:
            # Cupo agotado o demasiadas ubicaciones a la vez: mejor fallar que encolar.
            raise ProviderError(wait)
        self._free_at = now + wait + self.provider.spacing_s
        await asyncio.sleep(wait)
        try:
            # Una milla de margen cubre el redondeo de las coordenadas.
            response = await self.client.get(self.provider.path.format(lat=lat, lon=lon, radius=radius_nm + 1))
            response.raise_for_status()
            captured, contacts = parse(response.json(), self.clock())
        except (httpx.HTTPError, ValueError, KeyError, TypeError) as error:
            # Nunca el texto de la excepción: lleva la URL con las coordenadas.
            failed = getattr(error, "response", None)
            status = getattr(failed, "status_code", None)
            log.warning("Fallo del proveedor: %s %s", type(error).__name__, status or "")
            retry = _retry_after(failed)
            if status == 429:
                # El cupo es de todo el servidor, no de una ubicación.
                self._free_at = max(self._free_at, self.monotonic() + max(retry, self.ttl_s))
            raise ProviderError(retry) from None
        return Snapshot(captured, contacts, self.monotonic())
