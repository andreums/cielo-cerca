## ADDED Requirements

### Requirement: Cabecera y configuración

El panel SHALL mostrar una cabecera compacta con identidad, lugar, radio, estado de actualización, configuración y pantalla completa cuando exista. La configuración SHALL reunir ubicación, radio, tema, modo, unidades, tamaño de texto, otros aviones, rutas e instalación.

#### Scenario: Cambiar el radio
- **WHEN** se elige otro radio en la configuración
- **THEN** la hoja sigue abierta, se consulta con el radio nuevo y se descarta la respuesta anterior

### Requirement: Avión protagonista

La tarjeta SHALL mostrar aerolínea, modelo comercial, indicativo y matrícula, silueta, distancia como dato principal, ruta probable si existe, altitud, velocidad y tendencia. Sin modelo, el título SHALL ser indicativo, matrícula o ICAO, sin repetirlo.

#### Scenario: Sin ruta
- **WHEN** el avión no tiene ruta
- **THEN** no aparece el bloque ni queda un hueco

### Requirement: Detalle de un avión

Cada fila SHALL abrir su detalle sin cambiar el destacado ni detener la actualización.

#### Scenario: Sale del radio
- **WHEN** el avión consultado deja de llegar
- **THEN** el detalle lo indica

### Requirement: Temas y preferencias

SHALL existir Midnight, Daylight, Aviation Green, Amber Night, Airport y «Según el sistema», guardados en el dispositivo y aplicados antes del primer pintado.

#### Scenario: Recargar
- **WHEN** se recarga con un tema elegido
- **THEN** no se muestra antes otro tema

### Requirement: Modos de visualización

SHALL existir Classic, Compact y Gallery con los mismos datos. Compact SHALL mostrar hasta ocho aviones adicionales.

#### Scenario: Gallery con teclado
- **WHEN** los controles están ocultos y se pulsa una tecla o se mueve el foco
- **THEN** los controles se muestran

### Requirement: Datos anteriores solo tras un fallo

La etiqueta «Datos anteriores» SHALL aparecer únicamente cuando falle un refresco.

#### Scenario: Captura de caché
- **WHEN** la captura tiene antigüedad pero no ha fallado nada
- **THEN** no se etiqueta como anterior
