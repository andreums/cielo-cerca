# Cielo cerca · MVP

> Planteamiento inicial, anterior a la implementación. El estado actual está en el [README](../README.md) y en `openspec/`.

## Objetivo

Abrir la web, elegir ubicación y ver de un vistazo cuál es el avión en vuelo más cercano. El panel también debe poder quedarse abierto en una tablet junto a la ventana.

## Experiencia

1. **Configurar.** Ofrecer «Usar mi ubicación» y un ajuste manual de latitud y longitud. Pedir permiso de ubicación solo al tocar el botón. El radio inicial es de 10 millas náuticas, con opciones de 5 y 20. Guardar ubicación y radio en el navegador.
2. **Consultar.** Destacar indicativo o matrícula, modelo si la fuente lo incluye, distancia horizontal, altitud barométrica, velocidad sobre el suelo y tendencia vertical si está disponible. Debajo, mostrar hasta tres contactos adicionales. Los campos ausentes llevan un guion o se omiten, según el espacio.
3. **Dejar el panel abierto.** Usar la misma vista adaptable en móvil y tablet. El modo pantalla completa mantiene visibles la ubicación, el radio y la última actualización. La PWA se puede instalar en navegadores compatibles.

### Estados del panel

| Estado | Presentación |
|---|---|
| Consultando | Mensaje breve de carga. |
| Datos recientes | Avión destacado y hasta tres adicionales, según disponibilidad. |
| Consulta correcta sin contactos elegibles | «Sin aviones detectados» y acción «Cambiar radio». |
| Error con una consulta reciente guardada | Última captura con su hora y etiqueta «Datos anteriores». |
| Error sin captura utilizable | «No se pudieron actualizar los aviones» y acción «Reintentar». |

## Stack

| Capa | Elección |
|---|---|
| Web y PWA | React, TypeScript y Vite. CSS adaptable, manifiesto e iconos. Service worker para los archivos de la interfaz. |
| API | FastAPI, Pydantic y httpx. Un endpoint `GET /api/aircraft/nearby?lat=40.42&lon=-3.70&radius_nm=10`. |
| Fuente | [adsb.lol, endpoint radial de Madrid](https://api.adsb.lol/v2/point/40.42/-3.70/10). El backend adapta su respuesta a un contrato propio. |
| Estado | Preferencias en almacenamiento local. Caché efímera en memoria en un único proceso de API. |
| Despliegue | Docker Compose con Caddy y la API. Caddy sirve la web compilada y enruta `/api` desde el mismo dominio HTTPS. |
| Verificación | Pytest para el adaptador y los estados de proveedor. Playwright para configuración, panel, error y vista horizontal. |

## Decisiones iniciales

- **Refresco.** Consultar cada 15 segundos con la pestaña visible y al recuperar el foco. La API agrupa peticiones simultáneas con la misma clave y conserva la respuesta durante 15 segundos. Redondea coordenadas a dos decimales para la consulta de origen; añade un margen de una milla náutica y después filtra y calcula la distancia sobre el centro facilitado por el usuario.
- **Elegibilidad.** Una posición debe incluir coordenadas y antigüedad de hasta 30 segundos, contando el tiempo transcurrido desde la captura del proveedor. Excluir registros explícitamente en tierra y señales fijas identificadas. Ordenar por distancia horizontal. Mantener el destacado mientras siga siendo elegible, salvo que otro esté al menos 1 km más cerca. Los umbrales son iniciales y se pueden ajustar tras observar el panel.
- **Datos anteriores.** Si falla el proveedor, mostrar la última captura de la sesión durante un máximo de 60 segundos desde su hora de origen, con etiqueta visible. Si caduca, retirar las tarjetas. El service worker no cachea respuestas de la API; tras recargar sin conexión, la interfaz puede abrirse y ofrecer reintentar.
- **Ubicación.** Sin cuenta ni historial. Las coordenadas se guardan en el dispositivo y se transmiten al backend para solicitar datos. Evitar registrar las coordenadas en los logs de acceso.

## Criterios de aceptación

- Se puede configurar una ubicación sin conceder permiso de ubicación y el ajuste se conserva al volver a abrir la PWA.
- Una respuesta de prueba con un avión en vuelo, uno en tierra y una señal de torre muestra el primero con las unidades correctas.
- Una respuesta correcta vacía y un error de proveedor producen estados distintos.
- Una posición caducada desaparece del panel y los datos anteriores se distinguen claramente durante un fallo.
- El panel se lee en móvil vertical y tablet horizontal. La PWA se instala en un navegador compatible.

**Fuera del MVP.** Radar, alerta de sobrevuelo, rutas comerciales, origen y destino, histórico, cuentas y dispositivo dedicado. «Más cercano» se refiere a distancia horizontal; la app no infiere un sobrevuelo.
