/* DOCUMENTACION SIGECIT
 * Archivo: backend/routes/inicioRoutes.js
 * Función: Declara las rutas HTTP de indicadores del panel de inicio y enlaza sus controladores.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { Router } from "express";
import { consultarInicio } from "../controllers/inicioController.js";

const router = Router();

router.get(
  "/",
  (req, res, next) => {
    if (!req.session?.usuario) {
      return res.status(401).json({
        mensaje: "Debes iniciar sesión.",
      });
    }

    next();
  },
  consultarInicio,
);

export default router;
