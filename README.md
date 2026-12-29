# Cielo cerca

El avión en vuelo más cercano a una ubicación, en el móvil o en una tablet junto a la ventana.

<p>
  <img src="docs/img/movil.png" alt="Panel en el móvil con el modelo, la distancia, la silueta y la ruta probable" width="260">
  <img src="docs/img/tablet.png" alt="Modo Compact en una tablet apaisada" width="520">
</p>

*Capturas con datos inventados.*

## Qué hace

- Muestra aerolínea, modelo, indicativo, matrícula, distancia horizontal, altitud, velocidad, tendencia y en qué
  dirección está el avión respecto a ti.
- Enseña la **ruta probable** (origen y destino) cuando se puede deducir del indicativo.
- Lista otros aviones cercanos; al tocar uno se abre su ficha sin cambiar el destacado.
- Tres modos (Classic, Compact y Gallery), cinco temas más «según el sistema», unidades métricas o aeronáuticas y
  cuatro tamaños de texto.
- Pide tu ubicación al entrar, o puedes buscar un municipio o escribir coordenadas. Radio de 5 a 50 millas náuticas.
- Vista de radar animada y transiciones suaves, que respetan la reducción de movimiento.
- Mapa con OpenStreetMap, mapa del IGN u ortofoto PNOA y los aviones situados según su rumbo.
- Se instala como PWA. Sin cuentas ni historial: la ubicación y los ajustes se quedan en el dispositivo.

«Más cercano» significa distancia horizontal: la aplicación no indica que un avión pase por encima.

## Arrancar

Necesitas Docker con Compose.

    docker compose up -d --build        # http://localhost:8080

La ubicación del dispositivo y la instalación como PWA necesitan HTTPS (o `localhost`). Con un dominio:

    SITE_ADDRESS=cielo.ejemplo.es HTTP_PORT=80 HTTPS_PORT=443 docker compose up -d --build

Si ya hay un servidor en los puertos 80 y 443, deja los de por defecto y pon delante un proxy HTTPS que no
registre la parte `?lat=…&lon=…` de la URL.

## Ajustes del servidor

| Variable | Por defecto | Uso |
|---|---|---|
| `ADSB_PROVIDER` | `adsbfi` | `adsbfi` o `adsblol` |
| `ADSB_API_KEY` | vacío | Clave de adsb.lol, si tienes |
| `REFRESH_SECONDS` | `15` | Refresco del panel y caché de la API |
| `ROUTES` | `1` | `0` desactiva la consulta de rutas y aerolíneas a adsbdb |
| `GEOCODING` | `1` | `0` desactiva los nombres y la búsqueda de lugares (Nominatim) |
| `SITE_ADDRESS` | `:80` | Dominio para que Caddy sirva HTTPS |
| `HTTP_PORT`, `HTTPS_PORT` | `8080`, `8443` | Puertos publicados |

**Antes de usarlo, lee las [condiciones de las fuentes](docs/fuentes-y-licencias.md)**: la fuente por defecto solo
permite uso personal y no comercial.

## Desarrollo

    cd api && uv venv --python 3.12 .venv && uv pip install --python .venv -r requirements-dev.txt
    .venv/bin/python -m pytest
    .venv/bin/uvicorn app.main:app --no-access-log

    cd web && npm ci && npm run dev     # proxy de /api al puerto 8000
    npm test                            # compila y prueba con el Chrome instalado, API simulada

## Documentación

- [Arquitectura](docs/arquitectura.md)
- [API](docs/api.md)
- [Fuentes de datos y licencias](docs/fuentes-y-licencias.md)
- [Seguridad](docs/seguridad.md)
- [Cómo contribuir](CONTRIBUTING.md) · [Cambios](CHANGELOG.md)
- Especificaciones en [`openspec/`](openspec/) y el [planteamiento inicial](docs/mvp.md)

## Licencia

[MIT](LICENSE) para el código y las siluetas propias. Los datos, los logotipos y los catálogos de terceros
conservan [sus condiciones](docs/fuentes-y-licencias.md).
