/* DOCUMENTACION SIGECIT
 * Archivo: backend/controllers/citaController.js
 * Función: Recibe las peticiones HTTP de gestión de citas, valida datos y prepara las respuestas.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import {
  registrarCita,
  obtenerCitas,
  obtenerCitaPorId,
  existeConflictoHorario,
  actualizarCita,
  cancelarCita,
} from "../services/citaService.js";

import { pool } from "../config/database.js";

//Validar identificadores
function validarId(id) {
  return (
    (typeof id === "number" || typeof id === "string") &&
    /^[1-9]\d*$/.test(String(id)) &&
    Number.isSafeInteger(Number(id))
  );
}

//Validar fecha
function validarFecha(fecha) {
  if (typeof fecha !== "string") return false;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return false;
  }

  const [anio, mes, dia] = fecha.split("-").map(Number);
  const comprobacion = new Date(Date.UTC(anio, mes - 1, dia));

  if (
    comprobacion.getUTCFullYear() !== anio ||
    comprobacion.getUTCMonth() + 1 !== mes ||
    comprobacion.getUTCDate() !== dia
  ) {
    return false;
  }

  // No permitir citas en fechas anteriores al día actual
  const hoyEcuador = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Guayaquil",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  return fecha >= hoyEcuador;
}

//Validar hora
function validarHora(hora) {
  if (typeof hora !== "string") return false;

  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) {
    return false;
  }

  return true;
}

// REGISTRAR CITA
export async function crearCita(req, res) {
  try {
    const {
      id_cliente,
      id_usuario,
      fecha,
      hora,
      motivo,
      observaciones = "",
    } = req.body ?? {};

    if (!validarId(id_cliente) || !validarId(id_usuario)) {
      return res.status(400).json({
        mensaje: "Selecciona un cliente y un usuario válidos.",
      });
    }

    if (!validarFecha(fecha)) {
      return res.status(400).json({
        mensaje: "Ingresa una fecha válida que no sea anterior a hoy.",
      });
    }

    if (!validarHora(hora)) {
      return res.status(400).json({
        mensaje: "Ingresa una hora válida en formato HH:MM.",
      });
    }

    if (
      typeof motivo !== "string" ||
      motivo.trim().length < 5 ||
      motivo.trim().length > 200
    ) {
      return res.status(400).json({
        mensaje: "El motivo debe tener entre 5 y 200 caracteres.",
      });
    }

    if (typeof observaciones !== "string" || observaciones.length > 500) {
      return res.status(400).json({
        mensaje: "Las observaciones no pueden superar 500 caracteres.",
      });
    }

    // Comprobar que el cliente esté activo
    const cliente = await pool.query(
      `SELECT id_cliente
             FROM clientes
             WHERE id_cliente = $1 AND estado = 'activo'`,
      [id_cliente],
    );

    if (cliente.rows.length === 0) {
      return res.status(404).json({
        mensaje: "El cliente no existe o está inactivo.",
      });
    }

    // Comprobar que el usuario asignado esté activo
    const usuario = await pool.query(
      `SELECT id_usuario
             FROM usuarios
             WHERE id_usuario = $1 AND estado = 'activo'`,
      [id_usuario],
    );

    if (usuario.rows.length === 0) {
      return res.status(404).json({
        mensaje: "El usuario responsable no existe o está inactivo.",
      });
    }

    // Comprobar conflictos para cliente o empleado
    const conflicto = await existeConflictoHorario(
      id_cliente,
      id_usuario,
      fecha,
      hora,
    );

    if (conflicto) {
      return res.status(409).json({
        mensaje: "El cliente o empleado ya tiene una cita en ese horario.",
      });
    }

    const cita = await registrarCita({
      id_cliente,
      id_usuario,
      fecha,
      hora,
      motivo: motivo.trim(),
      observaciones: observaciones.trim(),
    });

    return res.status(201).json({
      mensaje: "Cita registrada correctamente.",
      cita,
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        mensaje: "Ya existe una cita con esos datos.",
      });
    }

    if (error.code === "23503") {
      return res.status(404).json({
        mensaje: "El cliente o usuario asociado no existe.",
      });
    }

    console.error("Error al registrar cita:", error);

    return res.status(500).json({
      mensaje: "No fue posible registrar la cita.",
    });
  }
}

// CONSULTAR TODAS LAS CITAS
export async function listarCitas(req, res) {
  try {
    const citas = await obtenerCitas();

    return res.status(200).json({
      mensaje: "Citas consultadas correctamente.",
      total: citas.length,
      citas,
    });
  } catch (error) {
    console.error("Error al consultar citas:", error);

    return res.status(500).json({
      mensaje: "No fue posible consultar las citas.",
    });
  }
}

// CONSULTAR CITA POR ID
export async function consultarCita(req, res) {
  try {
    const { id } = req.params;

    if (!validarId(id)) {
      return res.status(400).json({
        mensaje: "El identificador de la cita no es válido.",
      });
    }

    const cita = await obtenerCitaPorId(id);

    if (!cita) {
      return res.status(404).json({
        mensaje: "Cita no encontrada.",
      });
    }

    return res.status(200).json({
      mensaje: "Cita consultada correctamente.",
      cita,
    });
  } catch (error) {
    console.error("Error al consultar cita:", error);

    return res.status(500).json({
      mensaje: "No fue posible consultar la cita.",
    });
  }
}

// EDITAR CITA
export async function editarCita(req, res) {
  try {
    const { id } = req.params;

    if (!validarId(id)) {
      return res.status(400).json({
        mensaje: "El ID de la cita no es válido.",
      });
    }

    const citaActual = await obtenerCitaPorId(id);

    if (!citaActual) {
      return res.status(404).json({
        mensaje: "La cita no existe.",
      });
    }

    if (citaActual.estado !== "pendiente") {
      return res.status(409).json({
        mensaje: "Solo se pueden editar citas pendientes.",
      });
    }

    const turnoAsociado = await pool.query(
      "SELECT id_turno FROM turnos WHERE id_cita = $1 LIMIT 1",
      [id],
    );

    if (turnoAsociado.rows.length > 0) {
      return res.status(409).json({
        mensaje:
          "La cita ya tiene un turno asociado. No se puede editar directamente.",
      });
    }

    // No permitir cambiar el cliente ni el responsable
    // asignados originalmente a la cita.
    if (
      String(req.body?.id_cliente) !== String(citaActual.id_cliente) ||
      String(req.body?.id_usuario) !== String(citaActual.id_usuario)
    ) {
      return res.status(409).json({
        mensaje:
          "No puedes cambiar el cliente ni el empleado responsable de una cita existente.",
      });
    }

    const {
      id_cliente,
      id_usuario,
      fecha,
      hora,
      motivo,
      observaciones = "",
    } = req.body ?? {};

    if (!validarId(id_cliente) || !validarId(id_usuario)) {
      return res.status(400).json({
        mensaje: "Selecciona un cliente y un responsable válidos.",
      });
    }

    if (!validarFecha(fecha)) {
      return res.status(400).json({
        mensaje: "Ingresa una fecha válida que no sea anterior a hoy.",
      });
    }

    if (!validarHora(hora)) {
      return res.status(400).json({
        mensaje: "Ingresa una hora válida en formato HH:MM.",
      });
    }

    if (
      typeof motivo !== "string" ||
      motivo.trim().length < 5 ||
      motivo.trim().length > 200
    ) {
      return res.status(400).json({
        mensaje: "El motivo debe tener entre 5 y 200 caracteres.",
      });
    }

    if (typeof observaciones !== "string" || observaciones.length > 500) {
      return res.status(400).json({
        mensaje: "Las observaciones no pueden superar 500 caracteres.",
      });
    }

    const cliente = await pool.query(
      `
        SELECT id_cliente
        FROM clientes
        WHERE id_cliente = $1
          AND estado = 'activo'
      `,
      [id_cliente],
    );

    if (cliente.rows.length === 0) {
      return res.status(404).json({
        mensaje: "El cliente no existe o está inactivo.",
      });
    }

    const responsable = await pool.query(
      `
        SELECT id_usuario
        FROM usuarios
        WHERE id_usuario = $1
          AND rol = 'empleado'
          AND estado = 'activo'
      `,
      [id_usuario],
    );

    if (responsable.rows.length === 0) {
      return res.status(404).json({
        mensaje: "El empleado responsable no existe o está inactivo.",
      });
    }

    const conflicto = await existeConflictoHorario(
      id_cliente,
      id_usuario,
      fecha,
      hora,
      Number(id),
    );

    if (conflicto) {
      return res.status(409).json({
        mensaje: "El cliente o empleado ya tiene una cita en ese horario.",
      });
    }

    const cita = await actualizarCita(id, {
      id_cliente,
      id_usuario,
      fecha,
      hora,
      motivo: motivo.trim(),
      observaciones: observaciones.trim(),
    });

    if (!cita) {
      return res.status(409).json({
        mensaje: "La cita ya no está pendiente.",
      });
    }

    return res.status(200).json({
      mensaje: "Cita actualizada correctamente.",
      cita,
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        mensaje: "Ya existe una cita en ese horario.",
      });
    }

    if (error.code === "23503") {
      return res.status(409).json({
        mensaje: "El cliente o responsable asociado no es válido.",
      });
    }

    console.error("Error al editar cita:", error);

    return res.status(500).json({
      mensaje: "No fue posible actualizar la cita.",
    });
  }
}

// CANCELAR CITA
export async function anularCita(req, res) {
  try {
    const { id } = req.params;

    if (!validarId(id)) {
      return res.status(400).json({
        mensaje: "El ID de la cita no es válido.",
      });
    }

    const citaActual = await obtenerCitaPorId(id);

    if (!citaActual) {
      return res.status(404).json({
        mensaje: "La cita no existe.",
      });
    }

    if (citaActual.estado !== "pendiente") {
      return res.status(409).json({
        mensaje: "Solo se pueden cancelar citas pendientes.",
      });
    }

    const turnoAsociado = await pool.query(
      "SELECT id_turno FROM turnos WHERE id_cita = $1 LIMIT 1",
      [id],
    );

    if (turnoAsociado.rows.length > 0) {
      return res.status(409).json({
        mensaje:
          "La cita tiene un turno asociado. Cancélala desde Gestión de Turnos.",
      });
    }

    const cita = await cancelarCita(id);

    if (!cita) {
      return res.status(409).json({
        mensaje: "La cita ya no está pendiente.",
      });
    }

    return res.status(200).json({
      mensaje: "Cita cancelada correctamente.",
      cita,
    });
  } catch (error) {
    console.error("Error al cancelar cita:", error);

    return res.status(500).json({
      mensaje: "No fue posible cancelar la cita.",
    });
  }
}
