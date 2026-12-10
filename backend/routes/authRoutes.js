/* DOCUMENTACION SIGECIT
 * Archivo: backend/routes/authRoutes.js
 * Función: Declara las rutas HTTP de autenticación y sesiones y enlaza sus controladores.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { Router } from "express";

import {
  iniciarSesion,
  consultarSesion,
  cerrarSesion,
} from "../controllers/authController.js";

import { verificarAutenticacion } from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/login", iniciarSesion);

// Consultar la sesión actual
router.get("/mi-sesion", verificarAutenticacion, consultarSesion);

router.post("/logout", cerrarSesion);

export default router;
