/* DOCUMENTACION SIGECIT
 * Archivo: backend/server.js
 * Función: Inicializa Express, registra middlewares, expone el frontend y monta las rutas de la API.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import express from "express";
import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./config/database.js";

import usuarioRoutes from "./routes/usuarioRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import panelRoutes from "./routes/panelRoutes.js";
import clienteRoutes from "./routes/clienteRoutes.js";
import citaRoutes from "./routes/citaRoutes.js";
import empleadoRoutes from "./routes/empleadoRoutes.js";
import turnoRoutes from "./routes/turnoRoutes.js";
import perfilRoutes from "./routes/perfilRoutes.js";
import inicioRoutes from "./routes/inicioRoutes.js";
import reporteRoutes from "./routes/reporteRoutes.js";
import recuperacionRoutes from "./routes/recuperacionRoutes.js";

import { sessionMiddleware } from "./config/session.js";
import { protegerOrigen } from "./middlewares/proteccionCsrf.js";

const app = express();

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

const PORT = process.env.PORT || 3000;

// Obtener la ubicación del proyecto
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const frontendPath = path.join(__dirname, "../frontend");

// Configuración
app.use(express.json({ limit: "20kb" }));

// Protección contra solicitudes de otros orígenes.
app.use(protegerOrigen);

// Sesiones almacenadas en PostgreSQL
app.use(sessionMiddleware);

// Servir archivos del frontend
app.use(express.static(frontendPath));

// Ruta principal
app.get("/api", (req, res) => {
  res.json({
    mensaje: "Bienvenido al sistema SIGECIT",
    estado: "Servidor funcionando correctamente",
  });
});

// Rutas de usuarios
app.use("/api/usuarios", usuarioRoutes);

app.use("/api/auth", authRoutes);

app.use("/api/panel", panelRoutes);

app.use("/api/clientes", clienteRoutes);

app.use("/api/citas", citaRoutes);

app.use("/api/empleados", empleadoRoutes);

app.use("/api/turnos", turnoRoutes);

app.use("/api/perfil", perfilRoutes);

app.use("/api/inicio", inicioRoutes);

app.use("/api/reportes", reporteRoutes);

app.use("/api/recuperacion", recuperacionRoutes);

// Rutas inexistentes
app.use((req, res) => {
  res.status(404).json({
    mensaje: "Ruta no encontrada.",
  });
});

// Iniciar servidor
async function iniciarServidor() {
  try {
    // Comprobar la conexión antes de aceptar peticiones
    await pool.query("SELECT 1");

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Servidor SIGECIT ejecutándose en el puerto ${PORT}`);
    });
  } catch (error) {
    console.error("No fue posible conectar con PostgreSQL:", error.message);

    process.exitCode = 1;
    await pool.end();
  }
}

iniciarServidor().catch((error) => {
  console.error("Error inesperado al iniciar el servidor:", error.message);
  process.exitCode = 1;
});
