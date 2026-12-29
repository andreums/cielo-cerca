## Why

La interfaz del MVP se lee como un panel administrativo: cuatro botones grandes encima del avión, coordenadas como título, imágenes de 85 × 20 ampliadas, código `B738` en lugar del modelo y métricas sin jerarquía. En móvil, la distancia queda lejos del primer vistazo.

## What Changes

- Cabecera compacta y hoja de configuración.
- Tarjeta protagonista con aerolínea, modelo comercial, identificación, silueta vectorial, distancia, ruta tipo billete y métricas.
- Lista compacta con detalle por avión.
- Cinco temas y modo automático; modos Classic, Compact y Gallery; unidades y tamaño de texto.
- API: nombre del modelo, aerolínea, demora, rumbo y categoría.
- **Se retiran** las imágenes rasterizadas de VRSOperatorFlags.
- La «ruta probable», antes fuera del alcance, pasa a ser requisito.

## Capabilities

### Modified Capabilities

- `local-display`: composición, navegación, temas, modos y preferencias.
- `nearby-aircraft`: campos nuevos del contrato.

## Impact

Web y contrato de la API; las fuentes de datos, la caché, la frescura y el despliegue no cambian. Depende de `add-cielo-cerca-mvp`, aún sin archivar, y sustituye las decisiones 6 a 9 de su `design.md` (tres temas y «De sobremesa»).
