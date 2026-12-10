import { pool } from "../config/database.js";

export async function obtenerReporteDetalle(tipo, filtros) {
  const { desde, hasta, estado, empleado } = filtros;

  const valores = [desde, hasta, estado, empleado];

  let consulta = "";

  if (tipo === "clientes") {
    consulta = `
    SELECT
      cl.id_cliente AS id,
      cl.nombre,
      cl.apellido,
      cl.cedula,
      cl.correo,
      cl.telefono,
      cl.estado,
      cl.fecha_registro
    FROM clientes cl
    WHERE ($1::date IS NULL OR cl.fecha_registro::date >= $1::date)
      AND ($2::date IS NULL OR cl.fecha_registro::date <= $2::date)
      AND ($3::text IS NULL OR cl.estado = $3::text)
    ORDER BY cl.fecha_registro DESC, cl.id_cliente DESC
  `;
  }

  if (tipo === "citas") {
    consulta = `
      SELECT
        c.id_cita AS id,
        cl.nombre || ' ' || cl.apellido AS cliente,
        u.nombre AS responsable,
        c.fecha,
        c.hora,
        c.motivo,
        c.estado,
        c.fecha_registro
      FROM citas c
      JOIN clientes cl ON cl.id_cliente = c.id_cliente
      JOIN usuarios u ON u.id_usuario = c.id_usuario
      WHERE ($1::date IS NULL OR c.fecha >= $1::date)
        AND ($2::date IS NULL OR c.fecha <= $2::date)
        AND ($3::text IS NULL OR c.estado = $3)
        AND ($4::integer IS NULL OR c.id_usuario = $4)
      ORDER BY c.fecha DESC, c.hora DESC, c.id_cita DESC
    `;
  }

  if (tipo === "turnos") {
    consulta = `
      SELECT
        t.id_turno AS id,
        t.numero_turno,
        t.fecha_turno,
        cl.nombre || ' ' || cl.apellido AS cliente,
        u.nombre AS responsable,
        t.estado,
        t.hora_inicio,
        t.hora_fin,
        t.fecha_registro
      FROM turnos t
      JOIN citas c ON c.id_cita = t.id_cita
      JOIN clientes cl ON cl.id_cliente = c.id_cliente
      JOIN usuarios u ON u.id_usuario = c.id_usuario
      WHERE ($1::date IS NULL OR t.fecha_turno >= $1::date)
        AND ($2::date IS NULL OR t.fecha_turno <= $2::date)
        AND ($3::text IS NULL OR t.estado = $3)
        AND ($4::integer IS NULL OR c.id_usuario = $4)
      ORDER BY t.fecha_turno DESC,
               t.numero_turno DESC,
               t.id_turno DESC
    `;
  }

  if (tipo === "usuarios") {
    // La fecha de registro se consulta solo si existe en la tabla.
    const columnas = await pool.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'usuarios'
        AND column_name = 'fecha_registro'
    `);

    const tieneFecha = columnas.rowCount > 0;

    if (!tieneFecha && (desde || hasta)) {
      const error = new Error(
        "La tabla usuarios no tiene fecha_registro; no se puede filtrar este informe por fechas.",
      );
      error.status = 400;
      throw error;
    }

    const campoFecha = tieneFecha
      ? "u.fecha_registro"
      : "NULL::timestamp AS fecha_registro";

    const filtroFecha = tieneFecha
      ? `AND ($1::date IS NULL OR u.fecha_registro::date >= $1::date)
         AND ($2::date IS NULL OR u.fecha_registro::date <= $2::date)`
      : "";

    consulta = `
      SELECT
        u.id_usuario AS id,
        u.nombre,
        u.correo,
        u.rol,
        u.estado,
        ${campoFecha}
      FROM usuarios u
      WHERE ($3::text IS NULL OR u.estado = $3)
        AND ($4::integer IS NULL OR u.id_usuario = $4)
        ${filtroFecha}
      ORDER BY u.id_usuario DESC
    `;
  }

  if (!consulta) {
    const error = new Error("El tipo de informe no es válido.");
    error.status = 400;
    throw error;
  }

  const parametros = tipo === "clientes" ? valores.slice(0, 3) : valores;

  const resultado = await pool.query(consulta, parametros);

  return {
    tipo,
    filtros,
    total: resultado.rows.length,
    registros: resultado.rows,
  };
}
