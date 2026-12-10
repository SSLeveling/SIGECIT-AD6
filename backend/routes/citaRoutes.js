/* DOCUMENTACION SIGECIT
 * Archivo: backend/routes/citaRoutes.js
 * Función: Declara las rutas HTTP de gestión de citas y enlaza sus controladores.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { Router } from "express";

import {
  crearCita,
  listarCitas,
  consultarCita,
  editarCita,
  anularCita,
} from "../controllers/citaController.js";

import {
  verificarAutenticacion,
  permitirRoles,
} from "../middlewares/authMiddleware.js";

const router = Router();

// Todas las rutas requieren una sesión activa
router.use(verificarAutenticacion);

// Solo pueden acceder administradores y empleados
router.use(permitirRoles("administrador", "empleado"));

// Registrar una cita
router.post("/", crearCita);

// Consultar todas las citas
router.get("/", listarCitas);

// Consultar una cita por identificador
router.get("/:id", consultarCita);

// Solo el administrador puede editar o cancelar citas
router.put("/:id", permitirRoles("administrador"), editarCita);

router.patch("/:id/cancelar", permitirRoles("administrador"), anularCita);

export default router;
