/* DOCUMENTACION SIGECIT
 * Archivo: backend/middlewares/limiteRecuperacion.js
 * Función: Limita solicitudes e intentos de recuperación de contraseña.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { rateLimit } from "express-rate-limit";

const VENTANA = 15 * 60 * 1000;

function crearLimitador(maximo, operacion) {
  return rateLimit({
    windowMs: VENTANA,
    limit: maximo,

    standardHeaders: "draft-8",
    legacyHeaders: false,

    statusCode: 429,

    message: {
      mensaje:
        `Demasiados intentos de ${operacion}. ` +
        "Espera 15 minutos antes de intentarlo nuevamente.",
    },
  });
}

// Solicitud de código por correo.
export const limitarSolicitudCodigo = crearLimitador(
  10,
  "solicitud de recuperación",
);

// Verificación del código de seis dígitos.
export const limitarVerificacionCodigo = crearLimitador(30, "verificación");

// Actualización de la contraseña.
export const limitarRestablecimiento = crearLimitador(
  10,
  "restablecimiento de contraseña",
);
