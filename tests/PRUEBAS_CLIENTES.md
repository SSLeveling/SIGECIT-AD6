
# Pruebas funcionales de clientes - SIGECIT

## Objetivo

Verificar las operaciones de registro, consulta,
actualización y control de clientes del sistema.

## Elementos de configuración

- EC-007: Módulo de clientes.
- EC-019: Evidencias de pruebas.

## Precondiciones

- Usuario autenticado con permisos correspondientes.
- Base de datos de pruebas disponible.
- Utilización de datos ficticios.

## Casos de prueba

| ID | Escenario | Resultado esperado |
|---|---|---|
| CP-CLI-01 | Registrar cliente con datos válidos | Registro exitoso |
| CP-CLI-02 | Registrar cliente duplicado | Registro rechazado |
| CP-CLI-03 | Omitir campos obligatorios | Validación de datos |
| CP-CLI-04 | Buscar cliente existente | Cliente encontrado |
| CP-CLI-05 | Buscar cliente inexistente | Sin resultados |
| CP-CLI-06 | Actualizar datos de un cliente | Información actualizada |
| CP-CLI-07 | Cambiar el estado de un cliente | Estado actualizado |

## Procedimiento

1. Iniciar sesión con un usuario autorizado.
2. Acceder al módulo de clientes.
3. Seleccionar la operación correspondiente.
4. Introducir los datos de prueba.
5. Comparar el resultado obtenido con el esperado.
6. Registrar la evidencia correspondiente.

## Estado

Casos de prueba documentados, pendientes de ejecución.

## Criterio de aceptación

Las operaciones válidas deben procesarse correctamente.
Las operaciones inválidas deben rechazarse sin generar
registros inconsistentes.
