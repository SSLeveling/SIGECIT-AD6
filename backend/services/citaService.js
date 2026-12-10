import { pool } from "../config/database.js";

// =====================================
// REGISTRAR UNA CITA
// =====================================

export async function registrarCita(datos) {
  const { id_cliente, id_usuario, fecha, hora, motivo, observaciones } = datos;

  const consulta = `
        INSERT INTO citas (
            id_cliente,
            id_usuario,
            fecha,
            hora,
            motivo,
            estado,
            observaciones
        )
        VALUES ($1, $2, $3, $4, $5, 'pendiente', $6)
        RETURNING
            id_cita,
            id_cliente,
            id_usuario,
            fecha,
            hora,
            motivo,
            estado,
            observaciones,
            fecha_registro
    `;

  const valores = [id_cliente, id_usuario, fecha, hora, motivo, observaciones];

  const resultado = await pool.query(consulta, valores);

  return resultado.rows[0];
}

// =====================================
// CONSULTAR TODAS LAS CITAS
// =====================================

export async function obtenerCitas() {
  const consulta = `
        SELECT
            c.id_cita,
            c.id_cliente,
            c.id_usuario,
            cl.nombre AS nombre_cliente,
            cl.apellido AS apellido_cliente,
            u.nombre AS nombre_usuario,
            c.fecha,
            c.hora,
            c.motivo,
            c.estado,
            c.observaciones,
            c.fecha_registro
        FROM citas c
        INNER JOIN clientes cl
            ON c.id_cliente = cl.id_cliente
        INNER JOIN usuarios u
            ON c.id_usuario = u.id_usuario
        ORDER BY c.fecha DESC, c.hora DESC
    `;

  const resultado = await pool.query(consulta);

  return resultado.rows;
}

// =====================================
// CONSULTAR CITA POR ID
// =====================================

export async function obtenerCitaPorId(id) {
  const consulta = `
        SELECT
            c.id_cita,
            c.id_cliente,
            c.id_usuario,
            cl.nombre AS nombre_cliente,
            cl.apellido AS apellido_cliente,
            u.nombre AS nombre_usuario,
            c.fecha,
            c.hora,
            c.motivo,
            c.estado,
            c.observaciones,
            c.fecha_registro
        FROM citas c
        INNER JOIN clientes cl
            ON c.id_cliente = cl.id_cliente
        INNER JOIN usuarios u
            ON c.id_usuario = u.id_usuario
        WHERE c.id_cita = $1
    `;

  const resultado = await pool.query(consulta, [id]);

  return resultado.rows[0] || null;
}

// =====================================
// COMPROBAR CONFLICTO DE HORARIO
// =====================================

export async function existeConflictoHorario(
  id_cliente,
  id_usuario,
  fecha,
  hora,
  id_cita_excluida = null,
) {
  const consulta = `
    SELECT id_cita
    FROM citas
    WHERE fecha = $1
      AND hora = $2
      AND estado <> 'cancelada'
      AND (id_cliente = $3 OR id_usuario = $4)
      AND ($5::integer IS NULL OR id_cita <> $5)
    LIMIT 1
  `;

  const resultado = await pool.query(consulta, [
    fecha,
    hora,
    id_cliente,
    id_usuario,
    id_cita_excluida,
  ]);

  return resultado.rows.length > 0;
}

// =====================================
// ACTUALIZAR CITA PENDIENTE
// =====================================

export async function actualizarCita(id, datos) {
  const { id_cliente, id_usuario, fecha, hora, motivo, observaciones } = datos;

  const resultado = await pool.query(
    `
      UPDATE citas
      SET id_cliente = $1,
          id_usuario = $2,
          fecha = $3,
          hora = $4,
          motivo = $5,
          observaciones = $6
      WHERE id_cita = $7
        AND estado = 'pendiente'
      RETURNING *
    `,
    [id_cliente, id_usuario, fecha, hora, motivo, observaciones, id],
  );

  return resultado.rows[0] || null;
}

// =====================================
// CANCELAR CITA PENDIENTE
// =====================================

export async function cancelarCita(id) {
  const resultado = await pool.query(
    `
      UPDATE citas
      SET estado = 'cancelada'
      WHERE id_cita = $1
        AND estado = 'pendiente'
      RETURNING *
    `,
    [id],
  );

  return resultado.rows[0] || null;
}
