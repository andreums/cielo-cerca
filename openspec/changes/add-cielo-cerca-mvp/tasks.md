## 1. Fuente y despliegue

- [x] 1.1 Implementar el adaptador ADS-B (adsb.fi; adsb.lol opcional), el contrato de consulta y la caché.
- [x] 1.2 Probar filtrado, distancia, antigüedad y distinción entre vacío y error.
- [x] 1.3 Preparar Docker Compose y Caddy para servir PWA y API desde el mismo origen HTTPS.

## 2. Pantallas

- [x] 2.1 Implementar las vistas 01–04 de ubicación y radio con validación y persistencia.
- [x] 2.2 Implementar las vistas 05–07 de consulta y contactos adicionales con refresco y destacado estable.
- [x] 2.3 Implementar las vistas 08–10 de vacío, datos anteriores y recuperación.
- [x] 2.4 Implementar las vistas 11–12 de tablet e instalación, con manifiesto y service worker.

## 3. Aceptación

- [x] 3.1 Probar el recorrido Madrid → 10 NM → panel → cambiar radio y reabrir la PWA.
- [x] 3.2 Probar permiso denegado, coordenadas inválidas, cambio con petición pendiente, feed vacío, error y caducidad.
- [ ] 3.3 Revisar teclado, foco, contraste y lectura en móvil vertical y tablet horizontal.
- [ ] 3.4 Verificar la instalación y reapertura sin red en navegadores compatibles.
