import { pool } from "../config/database.js";

export async function obtenerDatosReporte(desde, hasta, idEmpleado, estado) {
  const parametros = [desde, hasta, idEmpleado, estado];

  // Estados válidos de las citas en SIGECIT
  const citaEstados = await pool.query(
    `
    SELECT
      c.estado,
      COUNT(*)::integer AS total
    FROM citas c
    WHERE ($1::date IS NULL OR c.fecha >= $1::date)
      AND ($2::date IS NULL OR c.fecha <= $2::date)
      AND ($3::integer IS NULL OR c.id_usuario = $3)
      AND ($4::text IS NULL OR c.estado = $4)
    GROUP BY c.estado
    ORDER BY c.estado
  `,
    parametros,
  );

  const citasPorMes = await pool.query(
    `
    SELECT
      TO_CHAR(DATE_TRUNC('month', c.fecha), 'YYYY-MM') AS mes,
      COUNT(*)::integer AS total
    FROM citas c
    WHERE ($1::date IS NULL OR c.fecha >= $1::date)
      AND ($2::date IS NULL OR c.fecha <= $2::date)
      AND ($3::integer IS NULL OR c.id_usuario = $3)
      AND ($4::text IS NULL OR c.estado = $4)
    GROUP BY DATE_TRUNC('month', c.fecha)
    ORDER BY DATE_TRUNC('month', c.fecha)
  `,
    parametros,
  );

  const turnoEstados = await pool.query(
    `
    SELECT
      t.estado,
      COUNT(*)::integer AS total
    FROM turnos t
    INNER JOIN citas c ON c.id_cita = t.id_cita
    WHERE ($1::date IS NULL OR t.fecha_turno >= $1::date)
      AND ($2::date IS NULL OR t.fecha_turno <= $2::date)
      AND ($3::integer IS NULL OR c.id_usuario = $3)
      AND ($4::text IS NULL OR c.estado = $4)
    GROUP BY t.estado
    ORDER BY t.estado
  `,
    parametros,
  );

  const desempeno = await pool.query(
    `
    SELECT
      u.id_usuario,
      u.nombre AS empleado,
      COUNT(t.id_turno)::integer AS turnos,
      COUNT(t.id_turno) FILTER (
        WHERE t.estado = 'atendido'
      )::integer AS atendidos
    FROM usuarios u
    LEFT JOIN citas c ON c.id_usuario = u.id_usuario
      AND ($1::date IS NULL OR c.fecha >= $1::date)
      AND ($2::date IS NULL OR c.fecha <= $2::date)
      AND ($4::text IS NULL OR c.estado = $4)
    LEFT JOIN turnos t ON t.id_cita = c.id_cita
      AND ($1::date IS NULL OR t.fecha_turno >= $1::date)
      AND ($2::date IS NULL OR t.fecha_turno <= $2::date)
    WHERE u.rol = 'empleado'
      AND ($3::integer IS NULL OR u.id_usuario = $3)
    GROUP BY u.id_usuario, u.nombre
    ORDER BY atendidos DESC, u.nombre ASC
  `,
    parametros,
  );

  const empleados = await pool.query(`
    SELECT id_usuario, nombre
    FROM usuarios
    WHERE rol = 'empleado'
    ORDER BY nombre ASC
  `);

  return {
    filtros: { desde, hasta, idEmpleado, estado },
    citas_por_estado: citaEstados.rows,
    citas_por_mes: citasPorMes.rows,
    turnos_por_estado: turnoEstados.rows,
    desempeno_empleados: desempeno.rows,
    empleados: empleados.rows,
  };
}
