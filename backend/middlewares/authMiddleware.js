/* DOCUMENTACION SIGECIT
 * Archivo: backend/middlewares/authMiddleware.js
 * Función: Comprueba sesión, estado vigente del usuario y permisos según rol.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { pool } from "../config/database.js";

// Comprobar que el usuario tenga una sesión activa
export async function verificarAutenticacion(req, res, next) {
  try {
    const idUsuario = req.session?.usuario?.id_usuario;

    if (!idUsuario) {
      return res.status(401).json({
        mensaje: "Debes iniciar sesión para continuar.",
      });
    }

    // Consultar el estado y rol actual en PostgreSQL

    const resultado = await pool.query(
      `SELECT id_usuario, nombre, correo, rol, estado, sesion_version
   FROM usuarios
   WHERE id_usuario = $1`,
      [idUsuario],
    );

    const usuario = resultado.rows[0];

    if (
      !usuario ||
      usuario.estado !== "activo" ||
      Number(req.session.usuario.sesion_version) !==
        Number(usuario.sesion_version)
    ) {
      return res.status(401).json({
        mensaje: "Tu sesión ya no es válida. Inicia sesión nuevamente.",
      });
    }

    // Datos verificados directamente desde PostgreSQL
    req.usuario = usuario;

    next();
  } catch (error) {
    console.error("Error al verificar autenticación:", error);

    return res.status(500).json({
      mensaje: "No fue posible verificar el acceso.",
    });
  }
}

// Comprobar los roles autorizados
export function permitirRoles(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({
        mensaje: "Debes iniciar sesión.",
      });
    }

    if (!rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({
        mensaje: "No tienes permisos para acceder a esta función.",
      });
    }

    next();
  };
}
