
# Pruebas funcionales de autenticación - SIGECIT

## Objetivo

Verificar el comportamiento del módulo de autenticación
ante diferentes escenarios de acceso al sistema.

## Elementos de configuración

- EC-005: Módulo de autenticación.
- EC-013: Seguridad y control de acceso.
- EC-019: Evidencias de pruebas.

## Precondiciones

- Sistema disponible en un entorno de pruebas.
- Base de datos configurada.
- Usuarios de prueba registrados.

## Casos de prueba

| ID | Escenario | Resultado esperado |
|---|---|---|
| CP-AUT-01 | Credenciales correctas | Acceso permitido |
| CP-AUT-02 | Contraseña incorrecta | Acceso rechazado |
| CP-AUT-03 | Usuario inexistente | Acceso rechazado |
| CP-AUT-04 | Campos obligatorios vacíos | Validación de campos |
| CP-AUT-05 | Usuario desactivado | Acceso rechazado |
| CP-AUT-06 | Acceso sin sesión al dashboard | Acceso restringido |
| CP-AUT-07 | Cierre de sesión | Finalización de la sesión |

## Procedimiento

1. Abrir la interfaz de autenticación.
2. Introducir los datos correspondientes al caso.
3. Ejecutar la operación.
4. Comparar el resultado obtenido con el esperado.
5. Registrar el resultado y la evidencia.

## Estado

Casos de prueba documentados, pendientes de ejecución.

## Criterio de aceptación

El resultado obtenido debe coincidir con el resultado
esperado de cada caso de prueba.
