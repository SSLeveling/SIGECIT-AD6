import { pool } from "../config/database.js";

export async function obtenerResumenInicio() {
  const resultado = await pool.query(`
    SELECT
      (SELECT COUNT(*) FROM clientes) AS clientes,
      (SELECT COUNT(*) FROM citas) AS citas,
      (SELECT COUNT(*) FROM turnos
       WHERE estado = 'esperando') AS turnos_pendientes,
      (SELECT COUNT(*) FROM turnos
       WHERE estado = 'atendido') AS atendidos
  `);

  const fila = resultado.rows[0];

  return {
    clientes: Number(fila.clientes),
    citas: Number(fila.citas),
    turnos_pendientes: Number(fila.turnos_pendientes),
    atendidos: Number(fila.atendidos),
  };
}

export async function obtenerActividadReciente() {
  const resultado = await pool.query(`
    SELECT tipo, descripcion, fecha, destino
    FROM (
      SELECT
        'cliente' AS tipo,
        'Cliente registrado: ' ||
          nombre || ' ' || apellido AS descripcion,
        fecha_registro AS fecha,
        '#clientes' AS destino
      FROM clientes

      UNION ALL

      SELECT
        'cita' AS tipo,
        'Cita registrada: ' ||
          COALESCE(motivo, 'Sin motivo') AS descripcion,
        fecha_registro AS fecha,
        '#citas' AS destino
      FROM citas

      UNION ALL

      SELECT
        'turno' AS tipo,
        'Turno N.º ' ||
          numero_turno::text || ' generado' AS descripcion,
        fecha_registro AS fecha,
        '#turnos' AS destino
      FROM turnos
    ) AS actividad
    WHERE fecha IS NOT NULL
    ORDER BY fecha DESC
    LIMIT 10
  `);

  return resultado.rows;
}
