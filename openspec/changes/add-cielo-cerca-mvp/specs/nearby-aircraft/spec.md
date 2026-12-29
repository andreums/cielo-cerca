## ADDED Requirements

### Requirement: Consulta radial y normalización de contactos

La API SHALL aceptar latitud entre −90 y 90, longitud entre −180 y 180 y radio de 5, 10 o 20 NM. SHALL devolver contactos elegibles ordenados por distancia horizontal e indicar el instante de captura.

#### Scenario: Filtrar contactos
- **WHEN** la fuente informa de contactos en vuelo, en tierra, fuera de radio o marcados como señales fijas
- **THEN** la API conserva los contactos elegibles dentro del radio calculado desde el centro solicitado

#### Scenario: Posición caducada
- **WHEN** la posición supera los 30 segundos al responder, incluida una lectura desde caché
- **THEN** la API excluye el contacto

#### Scenario: Respuesta vacía o fallo
- **WHEN** la consulta no tiene contactos elegibles o falla el proveedor
- **THEN** la API devuelve una lista vacía en el primer caso y un error de proveedor en el segundo
