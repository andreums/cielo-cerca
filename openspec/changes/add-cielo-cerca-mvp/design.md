## Context

Cielo cerca es una PWA para identificar de un vistazo el avión en vuelo más cercano. React, TypeScript y Vite para la web; FastAPI, Pydantic y httpx para la API. Caddy sirve la web compilada y enruta `/api` desde el mismo origen HTTPS. Docker Compose ejecuta ambos componentes.

- **Estado de partida.** El MVP está implementado con un solo tema oscuro, sin «De sobremesa» y con una tarjeta donde el indicativo es el dato principal. Las decisiones 6 a 11 describen el refinamiento y **aún no están implementadas**.
- **Referencias visuales.** No hay mockups en el paquete recibido. La referencia es el ejemplo de Madrid y el pack local de siluetas (once SVG, 336 × 150, morro a la izquierda, `currentColor`).
- **Ejemplo de referencia.** Boeing 737 MAX 8 · RYR96KE · 10,2 km de distancia horizontal · 1.800 ft de altitud barométrica · 321 km/h sobre el suelo · En descenso.

## Goals / Non-Goals

**Goals**

- En móvil vertical, leer modelo y distancia sin hacer scroll.
- En tablet horizontal, leer modelo y distancia a unos metros en el modo «De sobremesa».
- Tres temas con contraste comprobado y sin destello al cargar.
- Mantener los requisitos vigentes: estados de frescura, avión destacado estable, privacidad de la ubicación y uso con teclado.
- Abrir el panel de forma directa si hay configuración guardada.

**Non-Goals**

- El panel no predice sobrevuelos ni interpreta la distancia horizontal como altura o proximidad real en el aire.
- Ideas futuras, fuera de este cambio:
  - **Radar** o mapa del tráfico próximo.
  - **Dirección desde tu ubicación** («al noreste»): la posición del avión respecto a ti.
  - **Rumbo de vuelo** («rumbo 270°»): hacia dónde se mueve el avión. Es un dato distinto del anterior y, si se muestran ambos, cada uno llevará su etiqueta.
  - Alertas, histórico, cuentas y dispositivo dedicado.

## Decisions

### 1. Navegación

Dos rutas lógicas: `/configurar` y `/panel`. Coordenadas, radio y recuperación de geolocalización son pasos de configuración. Carga, vacío, datos anteriores y error son estados del panel. «Otros aviones» forma parte del mismo panel. «Apariencia» e instalación son diálogos sobre el panel; «De sobremesa» cambia su presentación.

### 2. Contrato

`GET /api/aircraft/nearby?lat=40.42&lon=-3.70&radius_nm=10` devuelve `source` (nombre y enlace), `captured_at` en UTC, `age_s` (antigüedad de la captura según el servidor), `refresh_s` y `aircraft` ordenados. Cada contacto lleva ICAO, indicativo, matrícula, distancia en km, altitud barométrica en pies, velocidad sobre el suelo en km/h, tendencia vertical, hora de posición y, si la hay, la ruta probable. Los campos opcionales admiten nulos. Una consulta correcta sin contactos devuelve una lista vacía. Una consulta inválida y un fallo del proveedor tienen respuestas diferenciadas.

El modelo se separa en dos campos:

| Campo | Origen | Uso | Ejemplo |
|---|---|---|---|
| `model` | código de tipo ICAO (`t`) | elegir silueta | `B38M` |
| `model_name` (**nuevo**) | descripción de la fuente (`desc`) | título de la tarjeta | `BOEING 737 MAX 8` |

adsb.fi envía `desc`; las muestras de adsb.lol revisadas no lo incluyen. El nombre se toma solo de la fuente, nunca de la silueta. Se permite ajustar las mayúsculas del fabricante («BOEING 737 MAX 8» → «Boeing 737 MAX 8») sin tocar el resto («AIRBUS A-320» → «Airbus A-320»). Si solo llega el código, el título es el código (`B38M`).

### 3. Fuente, consulta y caché

La fuente por defecto es adsb.fi (`/v3/lat/{lat}/lon/{lon}/dist/{nm}`), con al menos 1 s entre peticiones: el cupo sin clave de adsb.lol (500 al día) no permite un panel permanente. adsb.lol sigue disponible con `ADSB_PROVIDER=adsblol`. La API usa timeout y una caché acotada de 15 s en un proceso. Agrupa consultas por radio y coordenadas redondeadas a dos decimales, amplía en 1 NM la consulta al proveedor y filtra contra el centro exacto. Excluye posiciones ausentes o de más de 30 s, señales fijas identificadas y contactos explícitamente en tierra.

### 4. Actualización, frescura y recuperación

- Refresco cada **15 s** con el panel visible y al volver al primer plano. Las respuestas de una configuración anterior se descartan.
- El destacado se conserva mientras sea elegible salvo que otro esté al menos 1 km más cerca. ICAO resuelve empates.
- **Durante un refresco** se mantiene la vista completa, sin indicador de carga ni anuncio. Solo cambian los valores que cambien.
- **Datos anteriores:** tras un refresco fallido, la última captura se mantiene con el aviso «Datos anteriores» y su hora, hasta **60 s** desde la captura. Después se retiran las tarjetas y aparece el estado de error.
- Una respuesta vacía correcta retira las tarjetas e invalida la captura anterior.
- Al volver a la pestaña con una captura de más de 30 s y sin fallo, la línea de estado dice «Actualizando…», sin el aviso de datos anteriores.
- *Desajuste con lo implementado:* hoy la web también marca «Datos anteriores» si la captura supera 45 s sin que haya fallado nada. `local-display` 09 solo lo permite tras un fallo; este diseño sigue la especificación y esa condición debe retirarse.

### 5. Persistencia y privacidad

En el navegador se guardan la configuración, la preferencia de tema (`cielo:theme`) y el modo (`cielo:mode`). Cambiar ubicación o radio no altera tema ni modo. El service worker conserva los archivos de interfaz; la API usa `Cache-Control: no-store`. Las coordenadas se omiten de los registros. Para la ruta probable, a la base de rutas solo llega el indicativo.

### 6. Jerarquía y composición

**Orden de lectura:** modelo → distancia → indicativo → altitud, velocidad y tendencia → ruta y aerolínea → otros aviones. Visualmente, el indicativo va justo debajo del modelo, en tamaño secundario.

**Título de la tarjeta:** `model_name`; si falta, `model`; si falta el modelo, indicativo, matrícula o ICAO, en ese orden. El identificador que sirva de título no se repite debajo.

**Móvil vertical** (tarjeta compacta):

    Madrid · 10 NM                    ⋯
    Actualizado a las 12:41:22
    Boeing 737 MAX 8
    RYR96KE            [logotipo pequeño]
    10,2 km
    Distancia horizontal
    ◁── silueta lateral ──
    Altitud        Velocidad     Tendencia
    1.800 ft       321 km/h      ↘ En descenso
    Ruta probable  FCO → VLC
    Otros aviones (hasta tres)

- Modelo y distancia deben quedar visibles sin scroll en **390 × 664** y **360 × 640** (alto útil con las barras del navegador).
- La cabecera ocupa dos líneas. La primera, «ubicación · radio», con cada parte pulsable para cambiarla; el menú «⋯» contiene Apariencia, De sobremesa e Instalar. La segunda es la línea de estado: hora, «Actualizando…» o «Datos anteriores · 12:41:22». Así el aviso no desplaza el contenido.
- El título reserva dos líneas, para nombres como «Embraer EMB-550 Praetor 600».

**Tablet horizontal** (≥ 700 px de ancho): dos columnas. Izquierda: modelo, indicativo, distancia en cifras grandes y, debajo, las métricas secundarias. Derecha: silueta grande, logotipo, ruta y otros aviones.

**Cifras estables:** `font-variant-numeric: tabular-nums` y anchos reservados para los máximos previstos («37,0 km», «45.000 ft», «1.100 km/h», «En descenso»). Un dato ausente muestra «—» en su hueco.

**Elementos que ya existen:**

| Elemento | Decisión |
|---|---|
| Silueta local | Siempre en la tarjeta destacada, también cuando hay imagen de aerolínea. |
| Logotipo SVG (soaring-symbols) | Pequeño (alto 24–32 px), junto al indicativo. Secundario. |
| Imagen de aerolínea (VRSOperatorFlags) | Ocupa ese hueco si no hay logotipo (102 × 24) y se mantiene en la lista. |
| Ruta probable | Una línea, después de las métricas. Se omite si no hay ruta o no encaja con la posición. |
| Atribución de datos e imágenes | Al pie. |

Las tendencias se escriben «En ascenso», «En descenso» y «Nivelado», con flecha y texto en color neutro (hoy: «Subiendo» y «Bajando»).

### 7. Temas

Preferencia guardada y tema aplicado son cosas distintas:

| Preferencia | Tema aplicado |
|---|---|
| `system` «Según el sistema» (por defecto) | `day` o `night` según `prefers-color-scheme` |
| `day` «Luz de día» | `day` |
| `night` «Azul noche» | `night` |
| `dim` «Luz baja» | `dim`; solo manual |

**Tokens semánticos:**

| Token CSS | Azul noche | Luz de día | Luz baja |
|---|---|---|---|
| `--bg` fondo | `#101B29` | `#F4F6F3` | `#090C10` |
| `--surface` superficie | `#1A2839` | `#FFFFFF` | `#12171E` |
| `--text` | `#F6F1E4` | `#152630` | `#E9D7AC` |
| `--text-muted` texto secundario | `#B4BCC4` | `#4A5C66` | `#AD9F80` |
| `--border` | `#647A94` | `#72848D` | `#6E6550` |
| `--accent` | `#9ADCC6` | `#126550` | `#E3A08A` |
| `--on-accent` | `#101B29` | `#FFFFFF` | `#090C10` |
| `--alert` alerta | `#F1B968` | `#8A5300` | `#F2B134` |
| `--focus` foco | `#9ADCC6` | `#126550` | `#E3A08A` |
| `--silhouette` | `#F6F1E4` | `#152630` | `#CDBB90` |

El ámbar se reserva para avisos y pérdida de frescura. En Luz baja, texto, acento y alerta son cálidos, así que todo aviso lleva además icono y texto.

**Contraste calculado a partir de la paleta** (peor caso entre fondo y superficie):

| Par | Objetivo | Azul noche | Luz de día | Luz baja |
|---|---|---|---|---|
| Texto principal | 4,5:1 | 13,2 | 14,3 | 12,7 |
| Texto secundario | 4,5:1 | 7,8 | 6,4 | 6,9 |
| Acento como texto | 4,5:1 | 9,5 | 6,4 | 8,3 |
| Alerta | 4,5:1 | 8,4 | 5,8 | 9,5 |
| Texto de botón principal | 4,5:1 | 11,1 | 7,0 | 9,0 |
| Borde de controles | 3:1 | 3,4 | 3,6 | 3,1 |
| Foco | 3:1 | 9,5 | 6,4 | 8,3 |

**Comprobación:** una prueba recorre los tres temas, lee los tokens ya resueltos, calcula los pares de la tabla y falla por debajo del objetivo. Se completa con revisión visual de botones, campos y foco por teclado, incluidos los estados deshabilitado y seleccionado.

**Aplicación:**

- Variables CSS definidas en `[data-theme="day"|"night"|"dim"]`, no solo en `:root`, para que las tres vistas previas convivan.
- Un script pequeño y bloqueante en `<head>` lee `cielo:theme`, fija `data-theme` antes del primer pintado y tolera que el almacenamiento no esté disponible. Si es un fichero externo, se precachea.
- Con `system`, se escucha el cambio de `prefers-color-scheme`.
- Cada tema fija `color-scheme` y actualiza `<meta name="theme-color">`. Los colores de arranque del manifiesto quedan fijos en Azul noche.
- Logotipos e imágenes de aerolínea tienen fondo blanco propio. En Luz baja se atenúan (`filter: brightness(0.6)`) y nunca superan el tamaño secundario.

**Apariencia:** diálogo con la misma tarjeta de ejemplo en los tres temas y la opción «Según el sistema». La selección se aplica al momento; Esc o «Cerrar» devuelve el foco al botón que lo abrió.

### 8. Siluetas SVG

Resolución por código ICAO: **exacto → familia → genérico**, según `catalog.json`.

| Código | Resolución | Archivo |
|---|---|---|
| `B38M` | exacto | `boeing-737-max-8.svg` |
| `A20N` | familia | `airbus-a320.svg` |
| `E190` | familia | `embraer-ejet.svg` |
| `AT72` | exacto | `atr-72.svg` |
| desconocido (`ZZZZ`) o ausente | genérico | `generic-jet.svg` |

- Los once SVG se incluyen en el propio paquete web y se insertan en línea, con `currentColor` tomado de `--silhouette`. Así no hay una descarga que pueda fallar y el genérico siempre está disponible. Una máscara CSS no avisa si falla y dejaría la silueta invisible. (Hoy se usa máscara CSS.)
- Morro hacia la izquierda y encuadre común 336 × 150, con ese hueco reservado.
- Decorativa (`aria-hidden="true"`), porque el modelo ya está escrito al lado.
- La silueta aproximada nunca cambia el nombre que da la fuente.

### 9. Modos

**«Consulta»** es el modo por defecto. **«De sobremesa»** aumenta las cifras, reduce los controles (el menú pasa a un solo botón «⋯») y deja visibles modelo, distancia, silueta, ubicación, radio y hora.

- El modo y la pantalla completa son estados distintos. Se entra desde el menú con toque o con Enter/Espacio; si el navegador permite pantalla completa, se solicita en ese mismo gesto y se pide mantener la pantalla encendida.
- Se sale con un botón «Salir» siempre visible o con Esc. En pantalla completa Esc puede no llegar como tecla, así que también se sale del modo al recibir `fullscreenchange`.
- Sin pantalla completa (por ejemplo, en iPhone) el modo funciona igual dentro de la página.
- El modo se recuerda al recargar. La pantalla completa no puede recuperarse sin un gesto: se ofrece un botón «Pantalla completa».
- Ubicación y radio siguen pulsables en la cabecera.

### 10. Estados y vistas

| Vista (especificación) | Móvil vertical | Tablet horizontal | Comportamiento |
|---|---|---|---|
| 01 Elegir ubicación | Tres acciones apiladas | Columna centrada | Sin pedir permisos hasta tocar |
| 02 Introducir coordenadas | Formulario | Columna centrada | Error junto al campo; conserva valores |
| 03 Recuperar geolocalización | Dos salidas | Columna centrada | Coordenadas o búsqueda |
| 04 Elegir radio | 5, 10, 20 NM | Columna centrada | 10 por defecto; guarda al confirmar |
| 05 Cargar el panel | Cabecera y «Consultando el cielo» | Igual, texto grande | Solo en la primera respuesta |
| 06 Avión destacado | Tarjeta compacta | Dos columnas | Modelo y distancia primero |
| 07 Otros aviones | Hasta tres debajo | Columna derecha | Sin repetir el destacado |
| 08 Sin aviones | Mensaje y «Cambiar radio» | Igual, centrado | Retira las tarjetas |
| 09 Datos anteriores | Aviso en la línea de estado | Igual | Tarjetas intactas hasta 60 s |
| 10 Error | Mensaje, «Reintentar», «Cambiar ubicación» | Igual, centrado | Sin captura utilizable |
| 11 Tablet | — | «Consulta» o «De sobremesa» | Pantalla completa opcional |
| 12 Instalar | Diálogo desde «⋯» | Diálogo | «Instalar» / «Ahora no» o instrucciones |

### 11. Accesibilidad

- Foco visible con `--focus` (3 px) en todo control; orden de tabulación igual al visual.
- El menú y los diálogos se manejan con teclado, se cierran con Esc y devuelven el foco.
- Áreas táctiles de al menos 44 × 44 px.
- Una región `role="status"` anuncia los cambios de estado: consultando, aviones detectados, sin aviones, datos anteriores y error. No anuncia refrescos ni cambios de cifras.
- Con `prefers-reduced-motion: reduce` no hay transiciones ni animaciones; la información no depende de ellas.
- Avisos y tendencia se entienden sin color.

### 12. Especificaciones que deben revisarse

Este documento no modifica las especificaciones.

| Especificación | Revisión necesaria |
|---|---|
| `local-display` 06 | El modelo pasa a ser el título; hoy nombra indicativo, matrícula e ICAO. |
| `local-display` 11 | Incluir modelo y distancia entre lo legible y añadir «De sobremesa». |
| `local-display` (nuevo requisito) | «Apariencia», preferencia de tema y su persistencia. |
| `nearby-aircraft` | Añadir `model_name` al contrato. |
| `proposal.md` y `local-display` (nuevo) | La ruta probable está implementada a petición, no tiene requisito y la propuesta excluye las rutas. |

## Risks / Trade-offs

- Instalación, pantalla completa y bloqueo de apagado dependen del navegador. El panel sigue siendo utilizable sin ellos.
- La cobertura depende de los receptores. Una captura vacía se presenta como ausencia de detecciones en el radio.
- Sin `desc`, el título muestra un código poco legible.
- Helicópteros, avionetas y turbohélices fuera del catálogo se verán como un reactor genérico.
- Incluir las siluetas en el paquete aumenta un poco su tamaño a cambio de no depender de la red.
- adsb.fi es para uso personal y no comercial; los datos de ruta no pueden publicarse sin permiso; los logotipos son marcas de sus dueños. Todo ello debe revisarse antes de difundir la aplicación.
- La ruta probable puede ser errónea aunque encaje con la posición.

## Checklist de verificación visual

**Móvil vertical (390 × 664 y 360 × 640)**

- [ ] Modelo y distancia visibles sin scroll con el ejemplo de Madrid.
- [ ] Nombre largo en dos líneas sin solaparse.
- [ ] Sin scroll horizontal; cabecera en dos líneas.
- [ ] El aviso de datos anteriores no desplaza la tarjeta.
- [ ] Las cifras cambian sin mover el contenido.
- [ ] Siluetas de `B38M`, `A20N`, `E190`, `AT72` y un código desconocido, con el morro a la izquierda.
- [ ] Los tres temas en todas las vistas; Luz baja sin bloques blancos deslumbrantes.
- [ ] Sin destello de otro tema al recargar.

**Tablet horizontal (1180 × 820)**

- [ ] Modelo y distancia legibles a unos 3 m en «De sobremesa».
- [ ] Cifras a la izquierda y silueta a la derecha.
- [ ] Ubicación, radio y hora visibles.
- [ ] Entrar y salir del modo con toque y con teclado, con y sin pantalla completa.
- [ ] Recarga en «De sobremesa».

**Teclado y accesibilidad**

- [ ] Foco visible en los tres temas.
- [ ] Menú, Apariencia e Instalar manejables sin ratón.
- [ ] Anuncios solo en cambios de estado.
- [ ] Sin movimiento con `prefers-reduced-motion`.
