/* DOCUMENTACION SIGECIT
 * Archivo: backend/controllers/perfilController.js
 * Función: Recibe las peticiones HTTP de perfil y credenciales, valida datos y prepara las respuestas.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import {
  obtenerMiPerfil,
  cambiarMiContrasena,
} from "../services/perfilService.js";

function validarContrasena(clave) {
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

export async function consultarMiPerfil(req, res) {
  try {
    const perfil = await obtenerMiPerfil(req.session.usuario.id_usuario);

    if (!perfil || perfil.estado !== "activo") {
      return res.status(403).json({
        mensaje: "La cuenta está inactiva o no existe.",
      });
    }

    return res.status(200).json({
      mensaje: "Perfil consultado correctamente.",
      perfil,
    });
  } catch (error) {
    console.error("Error al consultar perfil:", error);

    return res.status(500).json({
      mensaje: "No fue posible consultar el perfil.",
    });
  }
}

export async function actualizarMiContrasena(req, res) {
  const { contrasenaActual, contrasenaNueva, confirmarContrasena } =
    req.body ?? {};

  if (typeof contrasenaActual !== "string" || !contrasenaActual.trim()) {
    return res.status(400).json({
      mensaje: "Ingresa tu contraseña actual.",
    });
  }

  if (contrasenaNueva !== confirmarContrasena) {
    return res.status(400).json({
      mensaje: "Las contraseñas nuevas no coinciden.",
    });
  }

  if (!validarContrasena(contrasenaNueva)) {
    return res.status(400).json({
      mensaje:
        "La nueva contraseña no cumple los requisitos de seguridad: mínimo 8 caracteres, una mayúscula, una minúscula, un número y un símbolo.",
    });
  }

  if (contrasenaNueva !== confirmarContrasena) {
    return res.status(400).json({
      mensaje: "Las contraseñas nuevas no coinciden.",
    });
  }

  try {
    const resultado = await cambiarMiContrasena(
      req.session.usuario.id_usuario,
      contrasenaActual,
      contrasenaNueva,
    );

    if (resultado.estado !== 200) {
      return res.status(resultado.estado).json({
        mensaje: resultado.mensaje,
      });
    }

    // La sesión actual adopta la nueva versión.
    // Todas las demás sesiones permanecen con la anterior.
    req.session.usuario.sesion_version = resultado.sesion_version;

    req.session.save((error) => {
      if (error) {
        console.error("Error al actualizar sesión:", error);

        return res.status(500).json({
          mensaje:
            "La contraseña cambió, pero debes iniciar sesión nuevamente.",
        });
      }

      return res.status(200).json({
        mensaje: resultado.mensaje,
      });
    });
  } catch (error) {
    console.error("Error al cambiar contraseña:", error);

    return res.status(500).json({
      mensaje: "No fue posible actualizar la contraseña.",
    });
  }
}
