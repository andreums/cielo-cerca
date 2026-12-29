# API

## `GET /api/aircraft/nearby`

| Parámetro | Valores |
|---|---|
| `lat` | −90 a 90 |
| `lon` | −180 a 180 |
| `radius_nm` | 5, 10, 20 o 50 (millas náuticas) |

Ejemplo: `/api/aircraft/nearby?lat=40.42&lon=-3.70&radius_nm=10`

```json
{
  "source": { "name": "adsb.fi", "url": "https://adsb.fi" },
  "captured_at": "2027-01-15T08:00:00Z",
  "age_s": 2.0,
  "refresh_s": 15,
  "aircraft": [
    {
      "icao": "000001", "callsign": "TST101", "registration": "XX-AAA",
      "model": "B738", "model_name": "BOEING 737-800", "category": "A3", "airline": null,
      "distance_km": 4.1, "bearing_deg": 57, "track_deg": 110,
      "altitude_ft": 12000, "speed_kmh": 556, "vertical": "descending", "vertical_fpm": -900,
      "position_time": "2027-01-15T07:59:59Z",
      "route": null
    }
  ]
}
```

- `bearing_deg` es dónde está el avión visto desde el punto consultado; `track_deg`, hacia dónde vuela.
- `vertical_fpm` es la velocidad vertical en pies por minuto, positiva al subir, o `null`.
- `vertical` es `climbing`, `descending`, `level` o `null`.
- `route`, si existe, es `{ "origin": { "code", "city" }, "destination": { "code", "city" } }`.
- Si la fuente falla responde `502` con `{ "error": "provider_unavailable" }`.
- Las respuestas llevan `Cache-Control: no-store`.

## `GET /api/place?lat=40.42&lon=-3.70`

Municipio de un punto, consultado con dos decimales: `{ "name": "Madrid" }`, o `null` si no se sabe.

## `GET /api/place/search?q=madrid`

Hasta cinco lugares: `{ "results": [{ "name", "detail", "lat", "lon" }] }`. `q` admite de 3 a 80 caracteres.
Si Nominatim falla, las dos rutas responden `502` con `{ "error": "geocoder_unavailable" }`.
