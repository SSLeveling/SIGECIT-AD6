import { pool } from "../config/database.js";

// Listar turnos con su cita, cliente y responsable
export async function obtenerTurnos() {
  const resultado = await pool.query(`
    SELECT
      t.id_turno,
      t.id_cita,
      t.numero_turno,
      t.fecha_turno,
      t.estado,
      t.hora_inicio,
      t.hora_fin,
      t.observaciones,
      t.fecha_registro,
      c.fecha AS fecha_cita,
      c.hora AS hora_cita,
      c.estado AS estado_cita,
      c.motivo,
      c.id_usuario,
      cl.nombre AS nombre_cliente,
      cl.apellido AS apellido_cliente,
      u.nombre AS nombre_responsable
    FROM turnos t
    JOIN citas c ON c.id_cita = t.id_cita
    JOIN clientes cl ON cl.id_cliente = c.id_cliente
    JOIN usuarios u ON u.id_usuario = c.id_usuario
    ORDER BY t.fecha_turno DESC, t.numero_turno ASC
  `);

  return resultado.rows;
}

// Consultar citas que todavía no tienen turno
export async function obtenerCitasDisponibles() {
  const resultado = await pool.query(`
    SELECT
      c.id_cita,
      c.fecha,
      c.hora,
      c.motivo,
      cl.nombre AS nombre_cliente,
      cl.apellido AS apellido_cliente,
      u.nombre AS nombre_responsable
    FROM citas c
    JOIN clientes cl ON cl.id_cliente = c.id_cliente
    JOIN usuarios u ON u.id_usuario = c.id_usuario
    LEFT JOIN turnos t ON t.id_cita = c.id_cita
    WHERE t.id_turno IS NULL
      AND c.estado = 'pendiente'
      AND cl.estado = 'activo'
      AND u.estado = 'activo'
    ORDER BY c.fecha ASC, c.hora ASC
  `);

  return resultado.rows;
}

// Consultar un turno
export async function obtenerTurnoPorId(id) {
  const resultado = await pool.query(
    `
      SELECT
        t.*,
        c.fecha AS fecha_cita,
        c.hora AS hora_cita,
        c.estado AS estado_cita,
        c.motivo,
        c.id_usuario,
        cl.nombre AS nombre_cliente,
        cl.apellido AS apellido_cliente,
        u.nombre AS nombre_responsable
      FROM turnos t
      JOIN citas c ON c.id_cita = t.id_cita
      JOIN clientes cl ON cl.id_cliente = c.id_cliente
      JOIN usuarios u ON u.id_usuario = c.id_usuario
      WHERE t.id_turno = $1
    `,
    [id],
  );

  return resultado.rows[0] || null;
}

// Generar un turno evitando numeraciones duplicadas
export async function generarTurno(id_cita) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const resultadoCita = await client.query(
      `
        SELECT
          c.id_cita,
          c.fecha,
          c.estado,
          c.id_usuario,
          cl.estado AS estado_cliente,
          u.estado AS estado_usuario
        FROM citas c
        JOIN clientes cl ON cl.id_cliente = c.id_cliente
        JOIN usuarios u ON u.id_usuario = c.id_usuario
        WHERE c.id_cita = $1
        FOR UPDATE OF c
      `,
      [id_cita],
    );

    const cita = resultadoCita.rows[0];

    if (!cita) {
      const error = new Error("La cita no existe.");
      error.status = 404;
      throw error;
    }

    if (!["pendiente"].includes(cita.estado)) {
      const error = new Error(
        "Solo se pueden generar turnos para citas pendientes.",
      );
      error.status = 409;
      throw error;
    }

    if (cita.estado_cliente !== "activo" || cita.estado_usuario !== "activo") {
      const error = new Error(
        "El cliente o responsable de la cita está inactivo.",
      );
      error.status = 409;
      throw error;
    }

    // Se utiliza la fecha real programada de la cita
    const fechaTurno = new Date(cita.fecha).toISOString().slice(0, 10);

    // Bloqueo transaccional por fecha.
    // Evita que dos solicitudes tomen el mismo número.
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1::text))", [
      fechaTurno,
    ]);

    const existente = await client.query(
      "SELECT id_turno FROM turnos WHERE id_cita = $1",
      [id_cita],
    );

    if (existente.rows.length > 0) {
      const error = new Error("Esta cita ya tiene un turno registrado.");
      error.status = 409;
      throw error;
    }

    const numeracion = await client.query(
      `
        SELECT COALESCE(MAX(numero_turno), 0) + 1 AS siguiente
        FROM turnos
        WHERE fecha_turno = $1
      `,
      [fechaTurno],
    );

    const numeroTurno = numeracion.rows[0].siguiente;

    const resultado = await client.query(
      `
        INSERT INTO turnos (
          id_cita,
          numero_turno,
          fecha_turno,
          estado
        )
        VALUES ($1, $2, $3, 'esperando')
        RETURNING *
      `,
      [id_cita, numeroTurno, fechaTurno],
    );

    await client.query("COMMIT");

    return resultado.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

// Cambiar estados de forma transaccional
export async function cambiarEstadoTurno(id_turno, accion, id_usuario, rol) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const consulta = await client.query(
      `
        SELECT
          t.id_turno,
          t.id_cita,
          t.estado,
          c.estado AS estado_cita,
          c.id_usuario,
          c.fecha,
          c.hora
        FROM turnos t
        JOIN citas c ON c.id_cita = t.id_cita
        WHERE t.id_turno = $1
        FOR UPDATE OF t, c
      `,
      [id_turno],
    );

    const turno = consulta.rows[0];

    if (!turno) {
      const error = new Error("El turno no existe.");
      error.status = 404;
      throw error;
    }

    // El empleado solo puede atender sus propias citas.
    // El administrador puede administrar todas.
    if (
      rol !== "administrador" &&
      String(turno.id_usuario) !== String(id_usuario)
    ) {
      const error = new Error("No tienes permiso para gestionar este turno.");
      error.status = 403;
      throw error;
    }

    let nuevoEstadoTurno;
    let nuevoEstadoCita = null;

    if (accion === "iniciar") {
      if (
        turno.estado !== "esperando" ||
        !["pendiente"].includes(turno.estado_cita)
      ) {
        const error = new Error(
          "Este turno no está disponible para iniciar atención.",
        );
        error.status = 409;
        throw error;
      }

      nuevoEstadoTurno = "en_atencion";

      await client.query(
        `
          UPDATE turnos
          SET estado = $1,
              hora_inicio = NOW()
          WHERE id_turno = $2
        `,
        [nuevoEstadoTurno, id_turno],
      );
    } else if (accion === "finalizar") {
      if (
        turno.estado !== "en_atencion" ||
        !["pendiente"].includes(turno.estado_cita)
      ) {
        const error = new Error(
          "Solo se puede finalizar un turno en atención.",
        );
        error.status = 409;
        throw error;
      }

      nuevoEstadoTurno = "atendido";
      nuevoEstadoCita = "completada";

      await client.query(
        `
          UPDATE turnos
          SET estado = $1,
              hora_fin = NOW()
          WHERE id_turno = $2
        `,
        [nuevoEstadoTurno, id_turno],
      );
    } else if (accion === "cancelar" || accion === "no-asistio") {
      if (
        turno.estado !== "esperando" ||
        !["pendiente"].includes(turno.estado_cita)
      ) {
        const error = new Error(
          "Solo se puede cancelar un turno que esté esperando.",
        );
        error.status = 409;
        throw error;
      }

      if (accion === "no-asistio") {
        const fechaHoraCita = await client.query(
          `
            SELECT
              (fecha + hora) <=
              (NOW() AT TIME ZONE 'America/Guayaquil')
              AS horario_transcurrido
            FROM citas
            WHERE id_cita = $1
          `,
          [turno.id_cita],
        );

        if (!fechaHoraCita.rows[0].horario_transcurrido) {
          const error = new Error(
            "No puedes marcar inasistencia antes del horario de la cita.",
          );
          error.status = 409;
          throw error;
        }
      }

      nuevoEstadoTurno = "cancelado";
      nuevoEstadoCita = accion === "no-asistio" ? "no_asistio" : "cancelada";

      await client.query(
        `
          UPDATE turnos
          SET estado = $1
          WHERE id_turno = $2
        `,
        [nuevoEstadoTurno, id_turno],
      );
    } else {
      const error = new Error("Acción no válida.");
      error.status = 400;
      throw error;
    }

    if (nuevoEstadoCita) {
      await client.query(
        `
          UPDATE citas
          SET estado = $1
          WHERE id_cita = $2
        `,
        [nuevoEstadoCita, turno.id_cita],
      );
    }

    await client.query("COMMIT");

    return {
      id_turno: Number(id_turno),
      id_cita: turno.id_cita,
      estado: nuevoEstadoTurno,
      estado_cita: nuevoEstadoCita || turno.estado_cita,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
