/* DOCUMENTACION SIGECIT
 * Archivo: backend/routes/perfilRoutes.js
 * Función: Declara las rutas HTTP de perfil y credenciales y enlaza sus controladores.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { Router } from "express";

import {
  consultarMiPerfil,
  actualizarMiContrasena,
} from "../controllers/perfilController.js";

import {
  enviarCodigoActual,
  validarCodigoActual,
  enviarCodigoNuevo,
  validarCodigoNuevo,
} from "../controllers/verificacionCorreoController.js";

import { verificarAutenticacion } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(verificarAutenticacion);

router.post("/correo/solicitar-actual", enviarCodigoActual);
router.post("/correo/verificar-actual", validarCodigoActual);
router.post("/correo/solicitar-nuevo", enviarCodigoNuevo);
router.post("/correo/confirmar-nuevo", validarCodigoNuevo);

router.get("/", consultarMiPerfil);
router.patch("/contrasena", actualizarMiContrasena);

export default router;
