/* DOCUMENTACION SIGECIT
 * Archivo: backend/controllers/recuperacionController.js
 * Función: Recibe las peticiones HTTP de recuperación de contraseñas, valida datos y prepara las respuestas.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import {
  solicitarRecuperacion,
  validarCodigoRecuperacion,
  restablecerContrasena,
} from "../services/recuperacionService.js";

function correoValido(correo) {
  return (
    typeof correo === "string" &&
    correo.length <= 150 &&
    /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(correo)
  );
}

function contrasenaValida(clave) {
  return (
    typeof clave === "string" &&
    clave.length >= 8 &&
    Buffer.byteLength(clave, "utf8") <= 72 &&
    /[A-Z]/.test(clave) &&
    /[a-z]/.test(clave) &&
    /[0-9]/.test(clave) &&
    /[^A-Za-z0-9]/.test(clave)
  );
}

export async function solicitarCodigo(req, res) {
  const correo = String(req.body?.correo || "")
    .trim()
    .toLowerCase();

  if (!correoValido(correo)) {
    return res.status(400).json({
      mensaje: "Ingresa un correo electrónico válido.",
    });
  }

  try {
    const resultado = await solicitarRecuperacion(correo);
    return res.status(200).json(resultado);
  } catch (error) {
    console.error("Error al solicitar recuperación:", error);

    return res.status(500).json({
      mensaje: "No fue posible procesar la solicitud.",
    });
  }
}

export async function verificarCodigo(req, res) {
  const correo = String(req.body?.correo || "")
    .trim()
    .toLowerCase();

  const codigo = req.body?.codigo;

  if (!correoValido(correo) || !/^\d{6}$/.test(codigo)) {
    return res.status(400).json({
      mensaje: "Ingresa el correo y un código de seis dígitos.",
    });
  }

  try {
    const resultado = await validarCodigoRecuperacion(correo, codigo);

    return res.status(resultado.estado).json(resultado);
  } catch (error) {
    console.error("Error al verificar recuperación:", error);

    return res.status(500).json({
      mensaje: "No fue posible verificar el código.",
    });
  }
}

export async function cambiarContrasenaRecuperacion(req, res) {
  const correo = String(req.body?.correo || "")
    .trim()
    .toLowerCase();

  const { token, contrasenaNueva, confirmarContrasena } = req.body ?? {};

  if (
    !correoValido(correo) ||
    typeof token !== "string" ||
    !/^[a-f0-9]{64}$/.test(token)
  ) {
    return res.status(400).json({
      mensaje: "La solicitud de recuperación no es válida.",
    });
  }

  if (contrasenaNueva !== confirmarContrasena) {
    return res.status(400).json({
      mensaje: "Las contraseñas nuevas no coinciden.",
    });
  }

  if (!contrasenaValida(contrasenaNueva)) {
    return res.status(400).json({
      mensaje:
        "La nueva contraseña debe tener al menos 8 caracteres, mayúscula, minúscula, número y símbolo.",
    });
  }

  try {
    const resultado = await restablecerContrasena(
      correo,
      token,
      contrasenaNueva,
    );

    return res.status(resultado.estado).json({
      mensaje: resultado.mensaje,
    });
  } catch (error) {
    console.error("Error al restablecer contraseña:", error);

    return res.status(500).json({
      mensaje: "No fue posible restablecer la contraseña.",
    });
  }
}
