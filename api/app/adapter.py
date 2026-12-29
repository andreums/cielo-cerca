"""Convierte la respuesta de adsb.lol en el contrato propio. Sin red ni reloj: todo llega por argumento."""

from dataclasses import dataclass
from datetime import datetime, timezone
from math import asin, atan2, cos, degrees, radians, sin, sqrt

NM_KM = 1.852
KNOT_KMH = 1.852
EARTH_KM = 6371.0088
MAX_POSITION_AGE_S = 30
LEVEL_FPM = 128
# Antenas de torre y vehículos de pista que emiten como si fueran aviones.
FIXED_TYPES = {"TWR", "GND"}


@dataclass(frozen=True)
class Contact:
    data: dict
    age_at_fetch_s: float


def distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    a = sin(radians(lat2 - lat1) / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(radians(lon2 - lon1) / 2) ** 2
    return 2 * EARTH_KM * asin(min(1.0, sqrt(a)))


def bearing_deg(lat1: float, lon1: float, lat2: float, lon2: float) -> int:
    """Demora inicial desde el primer punto al segundo; 0 es el norte."""
    d = radians(lon2 - lon1)
    y = sin(d) * cos(radians(lat2))
    x = cos(radians(lat1)) * sin(radians(lat2)) - sin(radians(lat1)) * cos(radians(lat2)) * cos(d)
    return round(degrees(atan2(y, x))) % 360


def _number(value) -> float | None:
    return float(value) if isinstance(value, (int, float)) and not isinstance(value, bool) else None


def _text(value) -> str | None:
    return value.strip() or None if isinstance(value, str) else None


def _is_fixed(raw: dict) -> bool:
    # Categorías C*: vehículos de superficie y obstáculos (DO-260B).
    return str(raw.get("category", "")).startswith("C") or any(
        str(raw.get(key, "")).strip().upper() in FIXED_TYPES for key in ("t", "r", "flight")
    )


def _rate(raw: dict) -> float | None:
    """Velocidad vertical en ft/min: barométrica y, si falta, geométrica."""
    rate = _number(raw.get("baro_rate"))
    return _number(raw.get("geom_rate")) if rate is None else rate


def _vertical(rate: float | None) -> str | None:
    if rate is None:
        return None
    return "climbing" if rate > LEVEL_FPM else "descending" if rate < -LEVEL_FPM else "level"


def parse(payload: dict, fetched_at: float) -> tuple[float, list[Contact]]:
    """Devuelve el instante de captura (epoch, s) y los contactos en vuelo con posición."""
    records = payload["ac"]
    if not isinstance(records, list):
        raise ValueError("respuesta sin lista de contactos")
    now_ms = _number(payload.get("now"))
    captured = now_ms / 1000 if now_ms else fetched_at
    delay = max(0.0, fetched_at - captured)
    contacts = []
    for raw in records:
        if not isinstance(raw, dict):
            continue
        lat, lon, seen = _number(raw.get("lat")), _number(raw.get("lon")), _number(raw.get("seen_pos"))
        hex_id = _text(raw.get("hex"))
        if lat is None or lon is None or seen is None or hex_id is None:
            continue
        if raw.get("alt_baro") == "ground" or _is_fixed(raw):
            continue
        speed = _number(raw.get("gs"))
        altitude = _number(raw.get("alt_baro"))
        track = _number(raw.get("track"))
        rate = _rate(raw)
        position_time = datetime.fromtimestamp(captured - seen, timezone.utc)
        contacts.append(Contact(
            data={
                "icao": hex_id.lower(),
                "callsign": _text(raw.get("flight")),
                "registration": _text(raw.get("r")),
                "model": _text(raw.get("t")),
                "model_name": _text(raw.get("desc")),
                "category": _text(raw.get("category")),
                "track_deg": None if track is None else round(track) % 360,
                "lat": lat,
                "lon": lon,
                "altitude_ft": None if altitude is None else round(altitude),
                "speed_kmh": None if speed is None else round(speed * KNOT_KMH),
                "vertical": _vertical(rate),
                "vertical_fpm": None if rate is None else round(rate),
                "position_time": position_time.isoformat().replace("+00:00", "Z"),
            },
            age_at_fetch_s=seen + delay,
        ))
    return captured, contacts


def eligible(contacts: list[Contact], lat: float, lon: float, radius_nm: int, elapsed_s: float) -> list[dict]:
    """Filtra contra el centro exacto y la antigüedad en el momento de responder, y ordena."""
    found = []
    for contact in contacts:
        if contact.age_at_fetch_s + elapsed_s > MAX_POSITION_AGE_S:
            continue
        data = dict(contact.data)
        data["bearing_deg"] = bearing_deg(lat, lon, data["lat"], data["lon"])
        distance = distance_km(lat, lon, data["lat"], data["lon"])
        if distance <= radius_nm * NM_KM:
            found.append((distance, data["icao"], data))
    return [{**data, "distance_km": round(distance, 2)} for distance, _, data in sorted(found, key=lambda f: f[:2])]
