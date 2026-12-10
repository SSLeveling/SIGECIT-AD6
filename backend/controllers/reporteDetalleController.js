/* DOCUMENTACION SIGECIT
 * Archivo: backend/controllers/reporteDetalleController.js
 * Función: Recibe las peticiones HTTP de informes individuales, valida datos y prepara las respuestas.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { obtenerReporteDetalle } from "../services/reporteDetalleService.js";

const estados = {
  clientes: ["activo", "inactivo"],
  usuarios: ["activo", "inactivo"],
  citas: ["pendiente", "completada", "cancelada", "no_asistio"],
  turnos: ["esperando", "en_atencion", "atendido", "cancelado"],
};

function fechaValida(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;

  const fecha = new Date(`${valor}T00:00:00Z`);

  return (
    !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor
  );
}

function hoyEcuador() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Guayaquil",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function consultarReporteDetalle(req, res) {
  const tipo = String(req.query.tipo || "").toLowerCase();

  if (!Object.hasOwn(estados, tipo)) {
    return res.status(400).json({
      mensaje: "Selecciona Clientes, Citas, Turnos o Usuarios.",
    });
  }

  const desde = req.query.desde || null;
  const hasta = req.query.hasta || null;
  const estado = req.query.estado || null;
  const empleado = req.query.empleado || null;

  if ((desde && !fechaValida(desde)) || (hasta && !fechaValida(hasta))) {
    return res.status(400).json({
      mensaje: "Las fechas ingresadas no son válidas.",
    });
  }

  if (desde && hasta && desde > hasta) {
    return res.status(400).json({
      mensaje: "La fecha inicial no puede superar la final.",
    });
  }

  const hoy = hoyEcuador();

  if ((desde && desde > hoy) || (hasta && hasta > hoy)) {
    return res.status(400).json({
      mensaje: "No puedes seleccionar fechas posteriores a hoy.",
    });
  }

  if (estado && !estados[tipo].includes(estado)) {
    return res.status(400).json({
      mensaje: "El estado seleccionado no corresponde al informe.",
    });
  }

  const idEmpleado = empleado ? Number(empleado) : null;

  if (
    idEmpleado !== null &&
    (!Number.isSafeInteger(idEmpleado) || idEmpleado <= 0)
  ) {
    return res.status(400).json({
      mensaje: "Selecciona un empleado válido.",
    });
  }

  if (idEmpleado !== null && tipo === "clientes") {
    return res.status(400).json({
      mensaje: "El informe de Clientes no admite filtro por empleado.",
    });
  }

  try {
    const reporte = await obtenerReporteDetalle(tipo, {
      desde,
      hasta,
      estado,
      empleado: idEmpleado,
    });

    return res.status(200).json({
      mensaje: "Informe detallado generado correctamente.",
      reporte,
    });
  } catch (error) {
    console.error("Error en reporte detallado:", error);

    return res.status(error.status || 500).json({
      mensaje: error.status
        ? error.message
        : "No fue posible consultar el informe detallado.",
    });
  }
}
