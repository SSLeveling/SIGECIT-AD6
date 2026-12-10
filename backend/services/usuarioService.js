import { pool } from "../config/database.js";
import bcrypt from "bcrypt";

export async function registrarUsuario(nombre, correo, contrasena) {
  // Proteger la contraseña antes de guardarla
  const contrasenaHash = await bcrypt.hash(contrasena, 12);

  // Insertar usuario mediante consulta parametrizada
  const sql = `
        INSERT INTO usuarios (
            nombre,
            correo,
            contrasena_hash,
            rol,
            estado
        )
        VALUES ($1, $2, $3, 'empleado', 'activo')
        RETURNING id_usuario, nombre, correo, rol
    `;

  const resultado = await pool.query(sql, [nombre, correo, contrasenaHash]);

  return resultado.rows[0];
}

export async function obtenerEmpleadosActivos() {
  const resultado = await pool.query(
    `
      SELECT
        id_usuario,
        nombre,
        rol
      FROM usuarios
      WHERE rol = 'empleado'
        AND estado = 'activo'
      ORDER BY nombre ASC
    `,
  );

  return resultado.rows;
}

export async function obtenerUsuarios() {
  const resultado = await pool.query(`
    SELECT id_usuario, nombre, correo, rol, estado
    FROM usuarios
    ORDER BY id_usuario ASC
  `);

  return resultado.rows;
}

export async function obtenerUsuarioPorId(id) {
  const resultado = await pool.query(
    `SELECT id_usuario, nombre, correo, rol, estado
     FROM usuarios
     WHERE id_usuario = $1`,
    [id],
  );

  return resultado.rows[0] || null;
}

export async function actualizarUsuario(id, nombre, correo) {
  const resultado = await pool.query(
    `UPDATE usuarios
     SET nombre = $1, correo = $2
     WHERE id_usuario = $3 AND rol = 'empleado'
     RETURNING id_usuario, nombre, correo, rol, estado`,
    [nombre, correo, id],
  );

  return resultado.rows[0] || null;
}

export async function cambiarEstadoUsuario(id, estado) {
  const resultado = await pool.query(
    `UPDATE usuarios
     SET estado = $1
     WHERE id_usuario = $2 AND rol = 'empleado'
     RETURNING id_usuario, nombre, correo, rol, estado`,
    [estado, id],
  );

  return resultado.rows[0] || null;
}

export async function cambiarContrasenaUsuario(id, contrasena) {
  const hash = await bcrypt.hash(contrasena, 12);

  const resultado = await pool.query(
    `UPDATE usuarios
     SET contrasena_hash = $1,
     sesion_version = sesion_version + 1
     WHERE id_usuario = $2 AND rol = 'empleado'
     RETURNING id_usuario`,
    [hash, id],
  );

  return resultado.rows[0] || null;
}
