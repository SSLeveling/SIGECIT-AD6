/* DOCUMENTACION SIGECIT
 * Archivo: backend/controllers/turnoController.js
 * Función: Recibe las peticiones HTTP de gestión de turnos, valida datos y prepara las respuestas.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import {
  obtenerTurnos,
  obtenerCitasDisponibles,
  obtenerTurnoPorId,
  generarTurno,
  cambiarEstadoTurno,
} from "../services/turnoService.js";

function validarId(valor) {
  return (
    /^[1-9]\d*$/.test(String(valor)) && Number.isSafeInteger(Number(valor))
  );
}

function manejarError(res, error, operacion) {
  if (error.status) {
    return res.status(error.status).json({
      mensaje: error.message,
    });
  }

  if (error.code === "23505") {
    return res.status(409).json({
      mensaje: "El turno o su número ya está registrado.",
    });
  }

  if (error.code === "23503") {
    return res.status(404).json({
      mensaje: "La cita asociada no existe.",
    });
  }

  console.error(`Error al ${operacion}:`, error);

  return res.status(500).json({
    mensaje: `No fue posible ${operacion}.`,
  });
}

export async function listarTurnos(req, res) {
  try {
    const turnos = await obtenerTurnos();

    return res.status(200).json({
      mensaje: "Turnos consultados correctamente.",
      total: turnos.length,
      turnos,
    });
  } catch (error) {
    return manejarError(res, error, "consultar los turnos");
  }
}

export async function listarCitasParaTurno(req, res) {
  try {
    const citas = await obtenerCitasDisponibles();

    return res.status(200).json({
      mensaje: "Citas disponibles consultadas correctamente.",
      total: citas.length,
      citas,
    });
  } catch (error) {
    return manejarError(res, error, "consultar las citas disponibles");
  }
}

export async function consultarTurno(req, res) {
  try {
    if (!validarId(req.params.id)) {
      return res.status(400).json({
        mensaje: "El ID del turno no es válido.",
      });
    }

    const turno = await obtenerTurnoPorId(req.params.id);

    if (!turno) {
      return res.status(404).json({
        mensaje: "Turno no encontrado.",
      });
    }

    return res.status(200).json({
      mensaje: "Turno consultado correctamente.",
      turno,
    });
  } catch (error) {
    return manejarError(res, error, "consultar el turno");
  }
}

export async function crearTurno(req, res) {
  try {
    const { id_cita } = req.body ?? {};

    if (!validarId(id_cita)) {
      return res.status(400).json({
        mensaje: "Selecciona una cita válida.",
      });
    }

    const turno = await generarTurno(id_cita);

    return res.status(201).json({
      mensaje: "Turno generado correctamente.",
      turno,
    });
  } catch (error) {
    return manejarError(res, error, "generar el turno");
  }
}

async function ejecutarAccion(req, res, accion, mensaje) {
  try {
    if (!validarId(req.params.id)) {
      return res.status(400).json({
        mensaje: "El ID del turno no es válido.",
      });
    }

    const turno = await cambiarEstadoTurno(
      req.params.id,
      accion,
      req.usuario.id_usuario,
      req.usuario.rol,
    );

    return res.status(200).json({
      mensaje,
      turno,
    });
  } catch (error) {
    return manejarError(res, error, "actualizar el turno");
  }
}

export function iniciarAtencion(req, res) {
  return ejecutarAccion(
    req,
    res,
    "iniciar",
    "Atención iniciada correctamente.",
  );
}

export function finalizarAtencion(req, res) {
  return ejecutarAccion(
    req,
    res,
    "finalizar",
    "Atención finalizada correctamente.",
  );
}

export function cancelarTurnoController(req, res) {
  return ejecutarAccion(
    req,
    res,
    "cancelar",
    "Turno y cita cancelados correctamente.",
  );
}

export function registrarInasistencia(req, res) {
  return ejecutarAccion(
    req,
    res,
    "no-asistio",
    "Inasistencia registrada correctamente.",
  );
}
