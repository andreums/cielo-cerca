## ADDED Requirements

### Requirement: 01 · Elegir ubicación

La PWA SHALL ofrecer «Usar mi ubicación», y «Introducir coordenadas» en el primer uso y desde «Cambiar ubicación».


### Requirement: 02 · Introducir coordenadas

La PWA SHALL mostrar campos de latitud y longitud, admitir coma y punto decimal y validar ambos rangos antes de continuar.

#### Scenario: Guardar coordenadas
- **WHEN** el usuario introduce coordenadas válidas y pulsa «Guardar ubicación»
- **THEN** la PWA abre el selector de radio con la ubicación elegida

#### Scenario: Coordenada incorrecta
- **WHEN** un valor está vacío o fuera del intervalo admitido
- **THEN** la PWA mantiene el formulario, señala el campo y conserva los valores introducidos

### Requirement: 03 · Recuperar geolocalización

La PWA SHALL pedir permiso tras pulsar «Usar mi ubicación» y ofrecer una salida manual si la posición no está disponible.

#### Scenario: Permiso denegado o posición no disponible
- **WHEN** la solicitud de geolocalización falla
- **THEN** la PWA muestra «Ubicación no disponible» con accesos a coordenadas y al ejemplo de Madrid

### Requirement: 04 · Elegir radio

La PWA SHALL ofrecer 5, 10 y 20 NM, preseleccionar 10 NM al inicio y persistir la selección y la ubicación al pulsar «Ver aviones».

#### Scenario: Reabrir tras guardar
- **WHEN** el usuario vuelve a abrir la PWA con preferencias válidas guardadas
- **THEN** se abre directamente el panel y se consulta con esa configuración

#### Scenario: Ajustar solo el radio
- **WHEN** el usuario cambia el radio desde el panel
- **THEN** conserva la ubicación y vuelve al panel al confirmar

### Requirement: 05 · Cargar el panel

La PWA SHALL mostrar «Consultando el cielo» con la ubicación y el radio mientras espera la primera respuesta de la configuración activa.

#### Scenario: Actualización periódica
- **WHEN** el panel ya muestra una captura y solicita el refresco
- **THEN** mantiene la vista actual durante la petición y descarta respuestas de una configuración anterior

### Requirement: 06 · Mostrar el avión destacado

La PWA SHALL mostrar indicativo o matrícula, con ICAO como último recurso, y distancia, altitud, velocidad y tendencia cuando estén disponibles. La cabecera del panel SHALL permitir cambiar ubicación o radio y mostrar la hora de actualización.

#### Scenario: Selección estable
- **WHEN** el avión destacado sigue siendo elegible y otro está al menos 1 km más cerca
- **THEN** el panel cambia al contacto más cercano

#### Scenario: Pérdida del destacado
- **WHEN** el avión destacado deja de ser elegible y quedan otros contactos
- **THEN** el panel muestra el contacto elegible más cercano

### Requirement: 07 · Consultar otros aviones

La PWA SHALL mostrar en el mismo panel hasta tres contactos adicionales dentro del radio, en orden de distancia y sin repetir el destacado.

#### Scenario: Lista de contactos adicionales
- **WHEN** llegan más de cuatro contactos elegibles
- **THEN** se muestran el destacado y los tres contactos restantes más cercanos

### Requirement: 08 · Mostrar ausencia de tráfico

La PWA SHALL mostrar «Sin aviones detectados» y «Cambiar radio» ante una respuesta correcta sin contactos elegibles.

#### Scenario: Consulta correcta vacía
- **WHEN** una actualización válida devuelve cero contactos
- **THEN** el panel retira las tarjetas e invalida la captura anterior

### Requirement: 09 · Mostrar datos anteriores

La PWA SHALL etiquetar como «Datos anteriores» la última captura de la misma ubicación y radio cuando falle el refresco y la captura tenga como máximo 60 segundos.

#### Scenario: Fallo transitorio
- **WHEN** falla una consulta con una captura de tráfico aún utilizable
- **THEN** el panel conserva sus tarjetas con la hora original de captura

### Requirement: 10 · Recuperar un fallo de consulta

La PWA SHALL mostrar «No se pudieron actualizar los aviones», «Reintentar» y «Cambiar ubicación» si falla la consulta y no existe una captura utilizable.

#### Scenario: Caducar datos anteriores
- **WHEN** la captura mostrada durante el fallo supera los 60 segundos
- **THEN** se retiran las tarjetas y el panel ofrece reintentar con la misma configuración

### Requirement: 11 · Usar el panel en tablet

La PWA SHALL adaptar el panel a orientación horizontal y ofrecer entrada y salida de pantalla completa donde el navegador lo permita.

#### Scenario: Vista horizontal
- **WHEN** se abre el panel en una tablet en horizontal
- **THEN** el indicativo, las métricas, la ubicación, el radio y la última actualización se leen en la vista principal

### Requirement: 12 · Instalar la PWA

La PWA SHALL ofrecer «Instalar» y «Ahora no» cuando pueda iniciar el flujo de instalación. Para navegadores compatibles con instalación manual SHALL mostrar cómo añadirla a la pantalla de inicio.

#### Scenario: Posponer instalación
- **WHEN** el usuario elige «Ahora no»
- **THEN** vuelve al panel y mantiene su configuración

#### Scenario: Abrir instalada sin conexión
- **WHEN** la PWA se abre sin conexión tras haberse cargado antes en ese dispositivo
- **THEN** abre la interfaz con la configuración guardada y ofrece reintentar la consulta
