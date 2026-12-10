/* DOCUMENTACION SIGECIT
 * Archivo: backend/routes/reporteRoutes.js
 * Función: Declara las rutas HTTP de estadísticas e informes y enlaza sus controladores.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { Router } from "express";
import { consultarReportes } from "../controllers/reporteController.js";
import { consultarReporteDetalle } from "../controllers/reporteDetalleController.js";

import {
  verificarAutenticacion,
  permitirRoles,
} from "../middlewares/authMiddleware.js";

const router = Router();

router.use(verificarAutenticacion);
router.use(permitirRoles("administrador"));

router.get("/", consultarReportes);

router.get("/detalle", consultarReporteDetalle);

export default router;
