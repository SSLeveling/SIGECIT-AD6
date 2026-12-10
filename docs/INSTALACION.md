# Guía de instalación de SIGECIT

## 1. Requisitos previos

- Git.
- Node.js y npm.
- Una base de datos PostgreSQL de pruebas.
- Visual Studio Code.
- Acceso autorizado al repositorio.

## 2. Clonar el repositorio

```bash
git clone https://github.com/SSLeveling/SIGECIT-AD6.git
cd SIGECIT-AD6
```

## 3. Seleccionar la rama de integración

```bash
git switch develop
git pull --ff-only origin develop
```

## 4. Instalar las dependencias

```bash
cd backend
npm ci
```

El comando npm ci instala las dependencias según las
versiones registradas en package-lock.json.

## 5. Configurar las variables de entorno

Crear localmente un archivo .env dentro de backend.

Consultar los archivos config/database.js,
config/session.js y los servicios de correo y recuperación
para identificar las variables necesarias.

Entre las variables utilizadas se encuentran:

- SESSION_SECRET
- CODIGOS_SECRET
- SMTP_USER
- SMTP_PASSWORD
- MAILJET_API_KEY
- MAILJET_SECRET_KEY

Los parámetros de conexión y correo deben configurarse
según el entorno de pruebas autorizado.

No utilizar credenciales de producción ni publicar
los valores de las variables.

## 6. Preparar la base de datos

Utilizar una base de datos de pruebas independiente.

Solicitar al administrador del proyecto el esquema SQL
autorizado y comprobar que existan las tablas requeridas.

## 7. Iniciar el servidor

Desde el directorio backend, ejecutar:

```bash
npm start
```

Consultar la dirección y el puerto indicados en la
terminal para acceder al sistema.

## 8. Verificación básica

- Comprobar el inicio del servidor.
- Verificar la conexión con PostgreSQL.
- Acceder a la interfaz de autenticación.
- Comprobar las funcionalidades con datos ficticios.

## 9. Protección de información

Antes de publicar cambios, verificar que el archivo
.env no se encuentre registrado en Git.

```bash
git check-ignore -v backend/.env
git ls-files -- backend/.env
```

Estos comandos deben ejecutarse desde la raíz del proyecto.

No publicar contraseñas, tokens, claves API ni datos
personales de usuarios o clientes.
