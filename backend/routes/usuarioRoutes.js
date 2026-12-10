/* DOCUMENTACION SIGECIT
 * Archivo: backend/routes/usuarioRoutes.js
 * Función: Declara las rutas HTTP de administración de usuarios y enlaza sus controladores.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { Router } from "express";

import {
  registrar,
  listarUsuarios,
  consultarUsuario,
  editarUsuario,
  actualizarEstadoUsuario,
  restablecerContrasenaUsuario,
} from "../controllers/usuarioController.js";

import {
  verificarAutenticacion,
  permitirRoles,
} from "../middlewares/authMiddleware.js";

const router = Router();

// Registro público: siempre crea un empleado.
router.post("/registro", registrar);

// Todas las operaciones siguientes requieren una cuenta activa.
router.use(verificarAutenticacion);

// Solo los administradores pueden gestionar usuarios.
router.use(permitirRoles("administrador"));

router.get("/", listarUsuarios);
router.get("/:id", consultarUsuario);
router.put("/:id", editarUsuario);
router.patch("/:id/estado", actualizarEstadoUsuario);
router.patch("/:id/contrasena", restablecerContrasenaUsuario);

export default router;
