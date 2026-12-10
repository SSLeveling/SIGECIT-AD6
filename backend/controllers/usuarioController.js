/* DOCUMENTACION SIGECIT
 * Archivo: backend/controllers/usuarioController.js
 * Función: Recibe las peticiones HTTP de administración de usuarios, valida datos y prepara las respuestas.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { registrarUsuario } from "../services/usuarioService.js";
import { obtenerEmpleadosActivos } from "../services/usuarioService.js";

import {
  obtenerUsuarios,
  obtenerUsuarioPorId,
  actualizarUsuario,
  cambiarEstadoUsuario,
  cambiarContrasenaUsuario,
} from "../services/usuarioService.js";

// Validar nombre completo

function validarNombre(nombre) {
  if (typeof nombre !== "string") {
    return false;
  }

  const limpio = nombre.trim().replace(/\s+/g, " ");
  const palabras = limpio.split(" ");

  if (limpio.length < 5 || limpio.length > 30) {
    return false;
  }

  if (palabras.length !== 2) {
    return false;
  }

  const patron = /^[\p{L}]+(?:['’-][\p{L}]+)*$/u;

  return palabras.every(
    (palabra) => palabra.length >= 2 && patron.test(palabra),
  );
}

// Validar correo
function validarCorreo(correo) {
  if (typeof correo !== "string") return false;

  if (correo.length > 150) return false;

  const patron = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

  return patron.test(correo);
}

// Validar contraseña
function validarContrasena(clave) {
  if (typeof clave !== "string") return false;

  return (
    clave.length >= 8 &&
    Buffer.byteLength(clave, "utf8") <= 72 &&
    /[A-Z]/.test(clave) &&
    /[a-z]/.test(clave) &&
    /[0-9]/.test(clave) &&
    /[^A-Za-z0-9]/.test(clave)
  );
}

export async function registrar(req, res) {
  try {
    const { nombre, correo, contrasena } = req.body ?? {};

    if (
      typeof nombre !== "string" ||
      typeof correo !== "string" ||
      typeof contrasena !== "string"
    ) {
      return res.status(400).json({
        mensaje: "Todos los campos son obligatorios.",
      });
    }

    const nombreLimpio = nombre.trim().replace(/\s+/g, " ");
    const correoLimpio = correo.trim().toLowerCase();

    if (!validarNombre(nombreLimpio)) {
      return res.status(400).json({
        mensaje:
          "Ingresa un nombre y un apellido válidos, de máximo 30 caracteres.",
      });
    }

    if (!validarCorreo(correoLimpio)) {
      return res.status(400).json({
        mensaje: "Ingresa un correo electrónico válido.",
      });
    }

    if (!validarContrasena(contrasena)) {
      return res.status(400).json({
        mensaje:
          "La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula, un número y un símbolo.",
      });
    }

    const usuario = await registrarUsuario(
      nombreLimpio,
      correoLimpio,
      contrasena,
    );

    return res.status(201).json({
      mensaje: "Usuario registrado correctamente.",
      usuario,
    });
  } catch (error) {
    if (error.code === "23505" && error.constraint === "usuarios_correo_key") {
      return res.status(409).json({
        mensaje: "Este correo electrónico ya está registrado.",
      });
    }

    console.error("Error de registro:", error.message);

    return res.status(500).json({
      mensaje: "No se pudo completar el registro.",
    });
  }
}

export async function listarEmpleadosActivos(req, res) {
  try {
    const empleados = await obtenerEmpleadosActivos();

    return res.status(200).json({
      mensaje: "Empleados consultados correctamente.",
      total: empleados.length,
      empleados,
    });
  } catch (error) {
    console.error("Error al consultar empleados:", error);

    return res.status(500).json({
      mensaje: "No fue posible consultar los empleados.",
    });
  }
}

export async function listarUsuarios(req, res) {
  try {
    const usuarios = await obtenerUsuarios();

    return res.status(200).json({
      mensaje: "Usuarios consultados correctamente.",
      total: usuarios.length,
      usuarios,
    });
  } catch (error) {
    console.error("Error al listar usuarios:", error);

    return res.status(500).json({
      mensaje: "No fue posible consultar los usuarios.",
    });
  }
}

export async function consultarUsuario(req, res) {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido." });
  }

  try {
    const usuario = await obtenerUsuarioPorId(id);

    if (!usuario) {
      return res.status(404).json({
        mensaje: "Usuario no encontrado.",
      });
    }

    return res.status(200).json({ usuario });
  } catch (error) {
    console.error("Error al consultar usuario:", error);

    return res.status(500).json({
      mensaje: "No fue posible consultar el usuario.",
    });
  }
}

export async function editarUsuario(req, res) {
  const id = Number(req.params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido." });
  }

  const { nombre, correo } = req.body ?? {};

  const nombreLimpio =
    typeof nombre === "string" ? nombre.trim().replace(/\s+/g, " ") : "";

  const correoLimpio =
    typeof correo === "string" ? correo.trim().toLowerCase() : "";

  if (!validarNombre(nombreLimpio)) {
    return res.status(400).json({
      mensaje: "Ingresa un nombre y apellido válidos, máximo 30 caracteres.",
    });
  }

  if (!validarCorreo(correoLimpio)) {
    return res.status(400).json({
      mensaje: "Ingresa un correo electrónico válido.",
    });
  }

  try {
    const existente = await obtenerUsuarioPorId(id);

    if (!existente) {
      return res.status(404).json({
        mensaje: "Usuario no encontrado.",
      });
    }

    if (existente.rol !== "empleado") {
      return res.status(403).json({
        mensaje: "No se permite modificar una cuenta administrativa.",
      });
    }

    const usuario = await actualizarUsuario(id, nombreLimpio, correoLimpio);

    return res.status(200).json({
      mensaje: "Usuario actualizado correctamente.",
      usuario,
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        mensaje: "El correo electrónico ya está registrado.",
      });
    }

    console.error("Error al editar usuario:", error);

    return res.status(500).json({
      mensaje: "No fue posible actualizar el usuario.",
    });
  }
}

export async function actualizarEstadoUsuario(req, res) {
  const id = Number(req.params.id);
  const { estado } = req.body ?? {};

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido." });
  }

  if (!["activo", "inactivo"].includes(estado)) {
    return res.status(400).json({
      mensaje: "El estado debe ser activo o inactivo.",
    });
  }

  try {
    const existente = await obtenerUsuarioPorId(id);

    if (!existente) {
      return res.status(404).json({
        mensaje: "Usuario no encontrado.",
      });
    }

    if (existente.rol !== "empleado") {
      return res.status(403).json({
        mensaje: "No se permite cambiar el estado de administradores.",
      });
    }

    if (existente.estado === estado) {
      return res.status(409).json({
        mensaje: `El usuario ya se encuentra ${estado}.`,
      });
    }

    const usuario = await cambiarEstadoUsuario(id, estado);

    return res.status(200).json({
      mensaje: `Usuario ${estado === "activo" ? "activado" : "desactivado"} correctamente.`,
      usuario,
    });
  } catch (error) {
    console.error("Error al cambiar estado:", error);

    return res.status(500).json({
      mensaje: "No fue posible cambiar el estado del usuario.",
    });
  }
}

export async function restablecerContrasenaUsuario(req, res) {
  const id = Number(req.params.id);
  const { contrasena } = req.body ?? {};

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido." });
  }

  if (!validarContrasena(contrasena)) {
    return res.status(400).json({
      mensaje:
        "La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula, un número y un símbolo.",
    });
  }

  try {
    const existente = await obtenerUsuarioPorId(id);

    if (!existente) {
      return res.status(404).json({
        mensaje: "Usuario no encontrado.",
      });
    }

    if (existente.rol !== "empleado") {
      return res.status(403).json({
        mensaje:
          "No se permite cambiar la contraseña de administradores desde este módulo.",
      });
    }

    await cambiarContrasenaUsuario(id, contrasena);

    return res.status(200).json({
      mensaje: "Contraseña actualizada correctamente.",
    });
  } catch (error) {
    console.error("Error al actualizar contraseña:", error);

    return res.status(500).json({
      mensaje: "No fue posible actualizar la contraseña.",
    });
  }
}
