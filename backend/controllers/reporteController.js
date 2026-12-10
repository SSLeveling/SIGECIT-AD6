/* DOCUMENTACION SIGECIT
 * Archivo: backend/controllers/reporteController.js
 * Función: Recibe las peticiones HTTP de estadísticas e informes, valida datos y prepara las respuestas.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { obtenerDatosReporte } from "../services/reporteService.js";

function fechaValida(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;

  const fecha = new Date(`${valor}T00:00:00Z`);

  return (
    !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor
  );
}

function obtenerFechaHoyEcuador() {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Guayaquil",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const obtener = (tipo) => partes.find((parte) => parte.type === tipo).value;

  return `${obtener("year")}-${obtener("month")}-${obtener("day")}`;
}

export async function consultarReportes(req, res) {
  try {
    const { desde, hasta, empleado, estado } = req.query;

    const fechaDesde = desde || null;
    const fechaHasta = hasta || null;

    if (
      (fechaDesde && !fechaValida(fechaDesde)) ||
      (fechaHasta && !fechaValida(fechaHasta))
    ) {
      return res.status(400).json({
        mensaje: "Ingresa fechas válidas.",
      });
    }

    if (fechaDesde && fechaHasta && fechaDesde > fechaHasta) {
      return res.status(400).json({
        mensaje: "La fecha inicial no puede ser posterior a la final.",
      });
    }

    const hoy = obtenerFechaHoyEcuador();

    if ((fechaDesde && fechaDesde > hoy) || (fechaHasta && fechaHasta > hoy)) {
      return res.status(400).json({
        mensaje: "No puedes seleccionar fechas posteriores a hoy.",
      });
    }

    const idEmpleado = empleado ? Number(empleado) : null;

    if (
      idEmpleado !== null &&
      (!Number.isSafeInteger(idEmpleado) || idEmpleado <= 0)
    ) {
      return res.status(400).json({
        mensaje: "El empleado seleccionado no es válido.",
      });
    }

    const estadosPermitidos = [
      "pendiente",
      "completada",
      "cancelada",
      "no_asistio",
    ];

    if (estado && !estadosPermitidos.includes(estado)) {
      return res.status(400).json({
        mensaje: "El estado de la cita no es válido.",
      });
    }

    const reporte = await obtenerDatosReporte(
      fechaDesde,
      fechaHasta,
      idEmpleado,
      estado || null,
    );

    return res.status(200).json({
      mensaje: "Reporte generado correctamente.",
      reporte,
    });
  } catch (error) {
    console.error("Error al generar reporte:", error);

    return res.status(500).json({
      mensaje: "No fue posible generar el reporte.",
    });
  }
}
