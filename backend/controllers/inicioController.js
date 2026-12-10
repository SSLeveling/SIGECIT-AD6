/* DOCUMENTACION SIGECIT
 * Archivo: backend/controllers/inicioController.js
 * Función: Recibe las peticiones HTTP de indicadores del panel de inicio, valida datos y prepara las respuestas.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import {
  obtenerResumenInicio,
  obtenerActividadReciente,
} from "../services/inicioService.js";

export async function consultarInicio(req, res) {
  try {
    const [resumen, actividad] = await Promise.all([
      obtenerResumenInicio(),
      obtenerActividadReciente(),
    ]);

    return res.status(200).json({
      mensaje: "Información del Inicio consultada correctamente.",
      resumen,
      actividad,
    });
  } catch (error) {
    console.error("Error al cargar Inicio:", error);

    return res.status(500).json({
      mensaje: "No fue posible consultar las estadísticas del Inicio.",
    });
  }
}
