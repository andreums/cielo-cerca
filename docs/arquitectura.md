# Arquitectura

    Navegador (PWA React) ── /api ──> Caddy ──> API FastAPI ──> adsb.fi o adsb.lol
                                        │            ├──────> adsbdb (solo el indicativo)
                                        │            └──────> Nominatim (lugar redondeado o texto buscado)
                                        └── web compilada y logotipos

| Carpeta | Contenido |
|---|---|
| `api/app/` | `main.py` (endpoint), `source.py` (fuente y caché), `adapter.py` (filtrado y distancias), `routes.py` (rutas), `geocode.py` (lugares) |
| `web/src/` | Pantallas, `components/`, catálogos en `data/` y siluetas en `aircraft/` |
| `web/e2e/` | Pruebas de navegador y capturas, con la API simulada |
| `splash/` | Proyecto Remotion de la animación de arranque |
| `tools/` | Recorte de logotipos y tabla de aeropuertos |

## Qué aviones se muestran

- Se descartan los que están en tierra, las señales de torre y vehículos, y las posiciones de más de 30 s.
- Se ordenan por distancia horizontal. El destacado se mantiene salvo que otro esté al menos 1 km más cerca.
- Si falla la actualización, la última captura se enseña como «Datos anteriores» hasta 60 s desde su origen.

## Cuidado con la fuente

La API pide a la fuente con las coordenadas redondeadas a dos decimales y una milla de margen, y filtra después
con las exactas. Las peticiones iguales se comparten y se guardan `REFRESH_SECONDS`; si la fuente responde 429,
se espera. Caddy quita las coordenadas de sus registros.

## Nombres e imágenes

- **Modelo:** `data/models.json` por código de tipo; si no está, la descripción de la fuente; si no, el código.
- **Aerolínea:** `data/airlines.json` por las tres letras del indicativo; si no, la que dé adsbdb.
- **Silueta:** código exacto, familia, categoría (helicóptero o ligero) o reactor genérico.
- **Logotipo:** se descarga al construir la imagen. En temas oscuros, su variante oscura o una placa clara.

## Aeropuertos

`api/app/data/airports.json` relaciona cada código OACI con IATA, nombre y ciudad (municipio). La aplicación
todavía no lo usa. Para actualizarlo, descarga `airports.csv` de [OurAirports](https://ourairports.com/data/) y ejecuta:

    python3 tools/airports.py airports.csv api/app/data/airports.json

## Animación de arranque

`cd splash && npm ci && npm run build` genera `web/public/splash.webp` (necesita `img2webp`).
