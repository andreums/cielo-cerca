"""Tope por visitante, para que uno solo no agote el cupo compartido de las fuentes. En memoria y sin registro."""

import ipaddress
import time
from collections import OrderedDict

MAX_CLIENTS = 10_000
# Peticiones por minuto. El panel pide 4 por pestaña; detrás de una misma IP puede haber varias personas.
LIMITS = {"aircraft": 60, "place": 15}


def client_key(address: str) -> str:
    """En IPv6 cada casa tiene un /64 entero: se cuenta como uno."""
    try:
        ip = ipaddress.ip_address(address)
    except ValueError:
        return address[:64]
    return str(ipaddress.ip_network(f"{ip}/64", strict=False)) if ip.version == 6 else str(ip)


class Limiter:
    """Cubo de fichas por visitante y grupo de rutas."""

    def __init__(self, limits: dict[str, int] = LIMITS, monotonic=time.monotonic):
        self.limits, self.monotonic = limits, monotonic
        self._buckets: OrderedDict[tuple[str, str], tuple[float, float]] = OrderedDict()

    def wait_s(self, group: str, address: str) -> int:
        """0 si la petición pasa; si no, los segundos que faltan."""
        per_minute = self.limits[group]
        key, now = (group, client_key(address)), self.monotonic()
        tokens, seen = self._buckets.pop(key, (float(per_minute), now))
        tokens = min(float(per_minute), tokens + (now - seen) * per_minute / 60)
        wait = 0 if tokens >= 1 else int((1 - tokens) * 60 / per_minute) + 1
        self._buckets[key] = (tokens - 1 if wait == 0 else tokens, now)
        while len(self._buckets) > MAX_CLIENTS:
            self._buckets.popitem(last=False)
        return wait
