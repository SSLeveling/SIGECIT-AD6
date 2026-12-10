/* DOCUMENTACION SIGECIT
 * Archivo: backend/routes/turnoRoutes.js
 * Función: Declara las rutas HTTP de gestión de turnos y enlaza sus controladores.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { Router } from "express";

import {
  listarTurnos,
  listarCitasParaTurno,
  consultarTurno,
  crearTurno,
  iniciarAtencion,
  finalizarAtencion,
  cancelarTurnoController,
  registrarInasistencia,
} from "../controllers/turnoController.js";

import {
  verificarAutenticacion,
  permitirRoles,
} from "../middlewares/authMiddleware.js";

const router = Router();

router.use(verificarAutenticacion);
router.use(permitirRoles("administrador", "empleado"));

router.get("/", listarTurnos);

router.get("/citas-disponibles", listarCitasParaTurno);

router.get("/:id", consultarTurno);

router.post("/", crearTurno);

router.patch("/:id/iniciar", iniciarAtencion);

router.patch("/:id/finalizar", finalizarAtencion);

router.patch(
  "/:id/cancelar",
  permitirRoles("administrador"),
  cancelarTurnoController,
);

router.patch("/:id/no-asistio", registrarInasistencia);

export default router;
