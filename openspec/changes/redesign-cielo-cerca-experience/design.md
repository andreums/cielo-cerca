## Context

Auditoría de la interfaz anterior:

| Problema | Solución |
|---|---|
| Cuatro botones de 48 px antes del contenido | Cabecera de una fila y hoja de configuración |
| Coordenadas como título | Nombre del lugar; coordenadas solo en configuración |
| Imágenes de 85 × 20 ampliadas y logotipo en bloque blanco | Siluetas SVG en línea y logotipo con variante para fondo oscuro |
| Código de tipo como modelo; aerolínea sin nombre | Catálogo de modelos y de aerolíneas |
| Cuatro métricas del mismo peso | Distancia protagonista y tres métricas menores |
| Un solo tema, sin preferencias | Tokens, cinco temas, modos, unidades y tamaño |
| Silueta por máscara CSS que puede desaparecer sin aviso | SVG incluido en el paquete |
| Helicópteros y avionetas dibujados como reactor | Tres siluetas propias nuevas |

## Goals / Non-Goals

- Entender en dos segundos qué avión es y a qué distancia está.
- Mismos componentes y datos en los tres modos.
- No cambian las fuentes ADS-B, la caché, los 30 s de posición ni los 60 s de captura.
- Sin cuentas ni radar.
- A petición del usuario, los nombres y la búsqueda de lugares usan Nominatim a través de la API: coordenadas redondeadas a dos decimales, sin autocompletar, con caché y una petición por segundo. La ubicación se pide al abrir por primera vez.

## Decisions

### Tokens

`--bg`, `--surface`, `--text`, `--muted`, `--line` (separadores decorativos), `--border` (controles, 3:1), `--accent`, `--on-accent`, `--alert`, `--sil`. El foco usa `--accent`. Escala de espaciado 4/8/12/16/24/40. `--zoom` multiplica el tamaño de texto (0,85, 1, 1,15, 1,3), incluidos los tamaños relativos al ancho.

| Tema | Fondo | Superficie | Texto | Acento | Alerta |
|---|---|---|---|---|---|
| Midnight | #101B29 | #182637 | #F6F1E4 | #9ADCC6 | #F1B968 |
| Daylight | #F4F6F3 | #FFFFFF | #152630 | #126550 | #8A4B00 |
| Aviation Green | #080F0C | #102019 | #D9FBE5 | #56E39F | #FFC857 |
| Amber Night | #100D08 | #1D170E | #F4D59A | #FFB347 | #FF8F6B |
| Airport | #111111 | #1C1C1C | #FFFFFF | #FFD43B | #FF9F6B |

«Según el sistema» elige Daylight o Midnight. Un script bloqueante (`theme.js`) fija `data-theme` antes del primer pintado. Todo aviso lleva icono y texto.

### Componentes

`AppHeader`, `ConnectionStatus`, `AircraftHero` (`AirlineIdentity`, `AircraftSilhouette`, `FlightRoute`, `FlightMetrics`), `NearbyAircraftList`, `AircraftDetail`, `SettingsSheet` (`ThemePicker`, `DisplayModePicker`), `EmptyState`, `ErrorState`, `FullscreenPanel` (Gallery). Tipografías Geist y Geist Mono (subconjunto latino, incluidas en el paquete) e iconos Lucide.

### Modos

- **Classic:** héroe y hasta tres aviones.
- **Compact:** héroe reducido y hasta ocho filas.
- **Gallery:** silueta grande, modelo, ruta y distancia. Funciona con o sin pantalla completa y pide mantener la pantalla encendida. Los controles se ocultan a los 5 s y vuelven con cualquier toque, tecla o foco; un control con foco nunca es invisible. Ubicación, radio y estado permanecen.

### Identidad y nombres

- Modelo: catálogo por código ICAO → descripción de la fuente → código. Nunca se deduce de la silueta.
- Aerolínea: catálogo local (soaring-symbols, MIT, más añadidos manuales) → nombre que da adsbdb → sin nombre.
- Logotipo: en temas oscuros, la variante oscura o, si no la hay, sobre una placa clara; sin fichero, solo el nombre.
- Lugar: municipio (Nominatim), «Mi ubicación», nombre escrito por la persona o «Ubicación elegida».
- Silueta: código exacto → familia → categoría (helicóptero, ligero) → reactor genérico.

### Unidades

Métricas (km, m, km/h), por defecto, o aeronáuticas (NM, ft, kt). La altitud sigue siendo barométrica.

### Dirección y rumbo

«Al noreste» es la posición respecto al observador (`bearing_deg`). «Rumbo 270°» es hacia dónde vuela (`track_deg`). Etiquetas distintas.

### Frescura

«Datos anteriores» solo tras un refresco fallido (se elimina la marca por antigüedad sin fallo). A los 60 s se retiran las tarjetas.

### Detalle

Una fila abre una hoja ligada al ICAO, que se sigue actualizando. Si el avión sale del radio, lo dice y conserva los últimos datos marcados como tales. El destacado no cambia.

## Risks / Trade-offs

- Sin las imágenes de libreas se pierden los colores de cada avión; a cambio, todo es nítido.
- Las siluetas de una misma familia se distinguen poco (puntas de ala, motores).
- Los logotipos son marcas de sus dueños; adsb.fi es de uso personal; los datos de ruta no se pueden publicar sin permiso.
- Gallery con controles ocultos exige que sigan siendo descubribles: el primer toque los muestra.
- Las pruebas automáticas no certifican WCAG 2.2 AA completo.
