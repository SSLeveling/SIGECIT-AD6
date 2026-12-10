/* DOCUMENTACION SIGECIT
 * Archivo: backend/controllers/authController.js
 * Función: Recibe las peticiones HTTP de autenticación y sesiones, valida datos y prepara las respuestas.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { autenticarUsuario } from "../services/authService.js";

export async function iniciarSesion(req, res) {
  try {
    const { correo, contrasena } = req.body ?? {};

    // Validar credenciales
    if (
      typeof correo !== "string" ||
      typeof contrasena !== "string" ||
      !correo.trim() ||
      !contrasena
    ) {
      return res.status(400).json({
        mensaje: "Debes ingresar tu correo y contraseña.",
      });
    }

    const correoLimpio = correo.trim().toLowerCase();

    // Autenticar usuario
    const usuario = await autenticarUsuario(correoLimpio, contrasena);

    if (!usuario) {
      return res.status(401).json({
        mensaje: "Correo o contraseña incorrectos.",
      });
    }

    if (usuario.estado !== "activo") {
      return res.status(403).json({
        mensaje: "Tu cuenta se encuentra inactiva. Contacta al administrador.",
      });
    }

    // Regenerar la sesión
    req.session.regenerate((error) => {
      if (error) {
        console.error("Error al regenerar la sesión:", error);

        return res.status(500).json({
          mensaje: "No fue posible iniciar la sesión.",
        });
      }

      // Guardar datos del usuario autenticado
      req.session.usuario = {
        id_usuario: usuario.id_usuario,
        nombre: usuario.nombre,
        rol: usuario.rol,
        sesion_version: usuario.sesion_version,
      };

      // Persistir sesión en PostgreSQL
      req.session.save((error) => {
        if (error) {
          console.error("Error al guardar la sesión:", error);

          return res.status(500).json({
            mensaje: "No fue posible guardar la sesión.",
          });
        }

        return res.status(200).json({
          mensaje: "Inicio de sesión exitoso.",
          usuario,
        });
      });
    });
  } catch (error) {
    console.error("Error al verificar credenciales:", error);

    return res.status(500).json({
      mensaje: "No fue posible verificar las credenciales.",
    });
  }
}

export function consultarSesion(req, res) {
  // Verificar si existe un usuario autenticado
  if (!req.session?.usuario) {
    return res.status(401).json({
      mensaje: "No hay una sesión activa.",
    });
  }

  // Consultar los datos de la sesión
  return res.status(200).json({
    mensaje: "Sesión activa.",
    usuario: req.session.usuario,
  });
}

export function cerrarSesion(req, res) {
  if (!req.session?.usuario) {
    return res.status(401).json({
      mensaje: "No hay una sesión activa.",
    });
  }

  req.session.destroy((error) => {
    if (error) {
      console.error("Error al cerrar sesión:", error);

      return res.status(500).json({
        mensaje: "No fue posible cerrar la sesión.",
      });
    }

    // Eliminar la cookie del navegador
    res.clearCookie("sigecit.sid", {
      path: "/",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    return res.status(200).json({
      mensaje: "Sesión cerrada correctamente.",
    });
  });
}
