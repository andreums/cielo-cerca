# Seguridad

| Medida | Dónde |
|---|---|
| Política de contenido (CSP) sin terceros, sin marcos ni referente; permisos solo para ubicación, pantalla completa y pantalla encendida | `Caddyfile` |
| Solo existen las tres pantallas y los ficheros publicados; lo demás es 404 | `Caddyfile` |
| Tope por visitante: 60 consultas de aviones y 15 de lugares por minuto (un `/64` cuenta como uno en IPv6) | `api/app/limit.py` |
| Pausa ante fallos o bloqueos de las fuentes | `api/app/source.py`, `api/app/geocode.py` |
| Contenedores de solo lectura, sin capacidades ni escalada, con límites de memoria, procesos y registros | `compose.yaml` |
| Sin coordenadas ni búsquedas en los registros | `Caddyfile`, `api/Dockerfile` |

La dirección del visitante se toma del último `X-Forwarded-For` que no sea de una red privada. Si publicas Caddy
directamente en una red local, los equipos de esa red pueden falsearla.

HTTPS estricto (HSTS) lo debe poner quien termine TLS: con `SITE_ADDRESS`, Caddy ya sirve HTTPS, pero no envía HSTS.

Para probar las cabeceras con los contenedores en marcha: `cd web && BASE_URL=http://localhost:8080 npx playwright test`.
