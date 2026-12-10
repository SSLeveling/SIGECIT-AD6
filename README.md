# SIGECIT

Sistema de Gestión de Citas y Turnos.

Proyecto desarrollado para la asignatura de Ingeniería de
Software II de la Universidad Técnica de Machala.

## Descripción

SIGECIT es una aplicación web que permite administrar
clientes, usuarios, citas, turnos y reportes.

## Tecnologías

- HTML, CSS y JavaScript.
- Node.js y Express.
- PostgreSQL.
- Git y GitHub.

## Integrantes - Grupo 2

- Josué Fuentes Maldonado.
- Luis Fajardo Díaz.
- Mario Arias Ayora.
- Alfonso Tene Macas.

## Versión inicial

1.0.0

## Actividad AD6

Gestión colaborativa de versiones y cambios mediante
Git y GitHub, aplicando las políticas establecidas
en el Plan de Gestión de Configuración del AD5.

## Funcionalidades principales

- Autenticación y gestión de sesiones.
- Administración de usuarios y roles.
- Registro y actualización de clientes.
- Gestión de citas y validación de horarios.
- Generación y seguimiento de turnos.
- Consulta y exportación de reportes.
- Recuperación de contraseñas.

## Estructura del proyecto

- backend/: lógica del servidor y acceso a datos.
- frontend/: interfaces y funcionalidades del cliente.
- docs/: documentación técnica.
- tests/: documentación y archivos de pruebas.

## Desarrollo colaborativo

El proyecto utiliza las siguientes ramas:

- main: versiones estables y aprobadas.
- develop: integración y verificación de cambios.
- feature/: desarrollo individual de mejoras.
- fix/: corrección de defectos.

Los cambios deben registrarse mediante commits descriptivos
y revisarse mediante pull requests antes de su integración.

## Seguridad

Las credenciales de acceso a la base de datos, servicios
de correo y secretos de sesión deben configurarse mediante
variables de entorno.

No se deben publicar archivos .env ni información
confidencial en el repositorio.

## Documentación técnica

La documentación adicional se encuentra en el directorio docs/.
