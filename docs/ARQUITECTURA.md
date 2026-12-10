# Arquitectura del sistema SIGECIT

## 1. Descripción general

SIGECIT es una aplicación web organizada mediante una
estructura cliente-servidor, con separación entre las
interfaces, la lógica del servidor y el almacenamiento
de información.

## 2. Frontend

El frontend utiliza HTML, CSS y JavaScript para presentar
las interfaces y gestionar la interacción con el usuario.

Sus principales componentes se encuentran en:

- frontend/index.html
- frontend/dashboard/
- frontend/dashboard/clientes/
- frontend/dashboard/citas/
- frontend/dashboard/turnos/
- frontend/dashboard/usuarios/
- frontend/dashboard/reportes/
- frontend/dashboard/perfil/

## 3. Backend

El backend utiliza Node.js y Express para gestionar las
solicitudes HTTP y ejecutar la lógica de la aplicación.

Su estructura comprende:

- routes/: definición de rutas.
- controllers/: recepción y procesamiento de solicitudes.
- services/: lógica de las operaciones.
- middlewares/: autenticación y mecanismos de seguridad.
- config/: configuración de sesiones y base de datos.
- server.js: punto de entrada del servidor.

## 4. Base de datos

El sistema utiliza PostgreSQL, alojado en Neon en el
entorno original del proyecto.

La configuración de conexión se administra desde:

backend/config/database.js

Las credenciales se mantienen fuera del repositorio.

## 5. Flujo general de comunicación

Usuario
-> Frontend
-> Rutas de Express
-> Controladores
-> Servicios
-> PostgreSQL

Los resultados son enviados al cliente mediante
respuestas HTTP.

## 6. Seguridad

El proyecto incorpora mecanismos de autenticación,
gestión de sesiones y control de acceso.

Entre los componentes registrados se encuentran:

- authMiddleware.js
- proteccionCsrf.js
- limiteRecuperacion.js
- session.js

## 7. Control de configuración

Esta documentación complementa el elemento EC-001
identificado en el AD5.

Los cambios realizados en la arquitectura deberán
registrarse y revisarse conforme al Plan de Gestión
de Configuración del Software.
