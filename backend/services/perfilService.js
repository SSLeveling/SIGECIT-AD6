import { pool } from "../config/database.js";
import bcrypt from "bcrypt";

export async function obtenerMiPerfil(idUsuario) {
  const resultado = await pool.query(
    `SELECT id_usuario, nombre, correo, rol, estado
     FROM usuarios
     WHERE id_usuario = $1`,
    [idUsuario],
  );

  return resultado.rows[0] || null;
}

export async function cambiarMiContrasena(
  idUsuario,
  contrasenaActual,
  contrasenaNueva,
) {
  const cliente = await pool.connect();

  try {
    await cliente.query("BEGIN");

    const resultado = await cliente.query(
      `SELECT contrasena_hash, estado
       FROM usuarios
       WHERE id_usuario = $1
       FOR UPDATE`,
      [idUsuario],
    );

    const usuario = resultado.rows[0];

    if (!usuario || usuario.estado !== "activo") {
      await cliente.query("ROLLBACK");
      return {
        estado: 403,
        mensaje: "Tu cuenta no está disponible.",
      };
    }

    const correcta = await bcrypt.compare(
      contrasenaActual,
      usuario.contrasena_hash,
    );

    if (!correcta) {
      await cliente.query("ROLLBACK");
      return {
        estado: 400,
        mensaje: "La contraseña actual es incorrecta.",
      };
    }

    const repetida = await bcrypt.compare(
      contrasenaNueva,
      usuario.contrasena_hash,
    );

    if (repetida) {
      await cliente.query("ROLLBACK");
      return {
        estado: 400,
        mensaje: "La nueva contraseña debe ser diferente a la actual.",
      };
    }

    const hash = await bcrypt.hash(contrasenaNueva, 12);

    const actualizado = await cliente.query(
      `UPDATE usuarios
       SET contrasena_hash = $1,
           sesion_version = sesion_version + 1
       WHERE id_usuario = $2
       RETURNING sesion_version`,
      [hash, idUsuario],
    );

    await cliente.query("COMMIT");

    return {
      estado: 200,
      mensaje: "Contraseña actualizada correctamente.",
      sesion_version: actualizado.rows[0].sesion_version,
    };
  } catch (error) {
    await cliente.query("ROLLBACK");
    throw error;
  } finally {
    cliente.release();
  }
}
