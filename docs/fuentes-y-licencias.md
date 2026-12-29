# Fuentes de datos y licencias

Condiciones consultadas el 29-12-2026. Compruébalas antes de usar o publicar un despliegue.

## Datos en tiempo real

| Fuente | Límite sin clave | Condiciones |
|---|---|---|
| [adsb.fi](https://adsb.fi) (por defecto) | 1 petición por segundo | Solo uso personal y no comercial; citar con enlace. [Términos](https://github.com/adsbfi/opendata) |
| [adsb.lol](https://adsb.lol) | 500 al día por IP (7.200 alimentando la red) | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/summary/) |
| [adsbdb](https://www.adsbdb.com/) | — | Datos de rutas de David J. Taylor y Jim Mason: no se pueden publicar ni incorporar a otra base sin permiso. Aquí solo se guardan seis horas en memoria |
| [Nominatim](https://operations.osmfoundation.org/policies/nominatim/) | 1 petición por segundo para toda la aplicación | Sin autocompletar, guardando las respuestas y atribuyendo a © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL) |
| Teselas de [OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/) | Uso moderado, sin descargas por adelantado | © colaboradores de OpenStreetMap (ODbL); exige enviar el referente |
| Mapa base IGN y ortofoto PNOA | Sin condiciones de uso declaradas en el servicio | CC BY 4.0 scne.es, © Instituto Geográfico Nacional |

ADS-B no transmite origen ni destino: la ruta es «probable» y se oculta si la posición no encaja con el trayecto.
El repositorio no contiene respuestas reales de estas fuentes; las de `api/tests/fixtures/` son inventadas.

## Incluido en el repositorio

| Qué | Origen | Licencia |
|---|---|---|
| Código y siluetas de `web/src/aircraft/` | Este proyecto | MIT |
| `web/src/data/airlines.json` | [soaring-symbols](https://github.com/soaring-symbols/soaring-symbols) y añadidos propios | MIT, © 2024 Anh Thang ([texto](../web/src/data/LICENCIAS.md)) |
| `api/app/data/airports.json` | [OurAirports](https://ourairports.com/data/) | Dominio público |

## Descargado al construir

| Qué | Licencia |
|---|---|
| Logotipos de [soaring-symbols](https://github.com/soaring-symbols/soaring-symbols) 1.0.0 | Ninguna: son marcas de cada aerolínea ([aviso](https://github.com/soaring-symbols/soaring-symbols/blob/main/DISCLAIMER.md)) |
| Tipografías Geist y Geist Mono | SIL OFL 1.1 |
| Iconos Lucide | ISC |
| Leaflet | BSD-2-Clause |

La animación de arranque se genera con [Remotion](https://www.remotion.dev/license), que es gratuito para personas y
equipos de hasta tres; revisa su licencia si es tu caso de otra forma.
