/* DOCUMENTACION SIGECIT
 * Archivo: backend/routes/recuperacionRoutes.js
 * Función: Declara las rutas HTTP de recuperación de contraseñas y enlaza sus controladores.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { Router } from "express";

import {
  solicitarCodigo,
  verificarCodigo,
  cambiarContrasenaRecuperacion,
} from "../controllers/recuperacionController.js";

import {
  limitarSolicitudCodigo,
  limitarVerificacionCodigo,
  limitarRestablecimiento,
} from "../middlewares/limiteRecuperacion.js";

const router = Router();

router.post("/solicitar", limitarSolicitudCodigo, solicitarCodigo);

router.post("/verificar", limitarVerificacionCodigo, verificarCodigo);

router.post(
  "/restablecer",
  limitarRestablecimiento,
  cambiarContrasenaRecuperacion,
);

export default router;
