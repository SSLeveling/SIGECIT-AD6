/* DOCUMENTACION SIGECIT
 * Archivo: backend/services/authService.js
 * Función: Implementa operaciones de negocio y acceso a datos de autenticación y sesiones.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { pool } from "../config/database.js";
import bcrypt from "bcrypt";

export async function autenticarUsuario(correo, contrasena) {
  const consulta = `
    SELECT
      id_usuario,
      nombre,
      correo,
      contrasena_hash,
      rol,
      estado,
      sesion_version
    FROM usuarios
    WHERE correo = $1
    LIMIT 1
  `;

  const resultado = await pool.query(consulta, [correo]);

  const usuario = resultado.rows[0];

  if (!usuario) {
    return null;
  }

  // Primero comprobar que la contraseña sea correcta
  const contrasenaCorrecta = await bcrypt.compare(
    contrasena,
    usuario.contrasena_hash,
  );

  if (!contrasenaCorrecta) {
    return null;
  }

  // Devolver el estado para que el controlador pueda distinguir
  // entre credenciales incorrectas y una cuenta inactiva.
  return {
    id_usuario: usuario.id_usuario,
    nombre: usuario.nombre,
    correo: usuario.correo,
    rol: usuario.rol,
    estado: usuario.estado,
    sesion_version: usuario.sesion_version,
  };
}
