/* DOCUMENTACION SIGECIT
 * Archivo: backend/routes/panelRoutes.js
 * Función: Declara las rutas HTTP de acceso al panel y enlaza sus controladores.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { Router } from "express";

import {
  verificarAutenticacion,
  permitirRoles,
} from "../middlewares/authMiddleware.js";

const router = Router();

// Ruta exclusiva para administradores
router.get(
  "/administrador",
  verificarAutenticacion,
  permitirRoles("administrador"),
  (req, res) => {
    res.status(200).json({
      mensaje: "Bienvenido al panel de administración.",
      usuario: {
        nombre: req.usuario.nombre,
        rol: req.usuario.rol,
      },
    });
  },
);

// Ruta para empleados y administradores
router.get(
  "/empleado",
  verificarAutenticacion,
  permitirRoles("empleado", "administrador"),
  (req, res) => {
    res.status(200).json({
      mensaje: "Bienvenido al panel de operaciones.",
      usuario: {
        nombre: req.usuario.nombre,
        rol: req.usuario.rol,
      },
    });
  },
);

export default router;
