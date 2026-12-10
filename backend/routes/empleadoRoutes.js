/* DOCUMENTACION SIGECIT
 * Archivo: backend/routes/empleadoRoutes.js
 * Función: Declara las rutas HTTP de consulta de empleados y enlaza sus controladores.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { Router } from "express";

import { listarEmpleadosActivos } from "../controllers/usuarioController.js";

import {
  verificarAutenticacion,
  permitirRoles,
} from "../middlewares/authMiddleware.js";

const router = Router();

router.use(verificarAutenticacion);
router.use(permitirRoles("administrador", "empleado"));

router.get("/", listarEmpleadosActivos);

export default router;
