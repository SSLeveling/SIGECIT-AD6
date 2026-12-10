/* DOCUMENTACION SIGECIT
 * Archivo: backend/controllers/verificacionCorreoController.js
 * Función: Recibe las peticiones HTTP de verificación del correo, valida datos y prepara las respuestas.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import {
  solicitarCodigoActual,
  verificarCodigoActual,
  solicitarCodigoNuevo,
  confirmarCorreoNuevo,
} from "../services/verificacionCorreoService.js";

const codigoValido = (codigo) =>
  typeof codigo === "string" && /^\d{6}$/.test(codigo);

async function responder(res, operacion) {
  try {
    const resultado = await operacion();
    return res.status(resultado.estado).json(resultado);
  } catch (error) {
    console.error("Error en verificación de correo:", error.message);

    return res.status(500).json({
      mensaje: "No fue posible completar la verificación de correo.",
    });
  }
}

export async function enviarCodigoActual(req, res) {
  return responder(res, () =>
    solicitarCodigoActual(req.session.usuario.id_usuario),
  );
}

export async function validarCodigoActual(req, res) {
  const { codigo } = req.body ?? {};

  if (!codigoValido(codigo)) {
    return res.status(400).json({
      mensaje: "Ingresa un código de seis dígitos.",
    });
  }

  return responder(res, () =>
    verificarCodigoActual(req.session.usuario.id_usuario, codigo),
  );
}

export async function enviarCodigoNuevo(req, res) {
  const { correoNuevo } = req.body ?? {};

  if (typeof correoNuevo !== "string") {
    return res.status(400).json({
      mensaje: "Ingresa el correo nuevo.",
    });
  }

  const correo = correoNuevo.trim().toLowerCase();

  if (
    correo.length > 150 ||
    !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(correo)
  ) {
    return res.status(400).json({
      mensaje: "Ingresa un correo electrónico válido.",
    });
  }

  return responder(res, () =>
    solicitarCodigoNuevo(req.session.usuario.id_usuario, correo),
  );
}

export async function validarCodigoNuevo(req, res) {
  const { codigo } = req.body ?? {};

  if (!codigoValido(codigo)) {
    return res.status(400).json({
      mensaje: "Ingresa un código de seis dígitos.",
    });
  }

  return responder(res, () =>
    confirmarCorreoNuevo(req.session.usuario.id_usuario, codigo),
  );
}
