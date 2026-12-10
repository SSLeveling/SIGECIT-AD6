/* DOCUMENTACION SIGECIT
 * Archivo: backend/middlewares/proteccionCsrf.js
 * Función: Verifica el origen de las operaciones de escritura para reducir el riesgo CSRF.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

const METODOS_SEGUROS = new Set(["GET", "HEAD", "OPTIONS"]);

export function protegerOrigen(req, res, next) {
  if (METODOS_SEGUROS.has(req.method)) {
    return next();
  }

  // Solo proteger las operaciones de nuestra API.
  if (!req.path.startsWith("/api/")) {
    return next();
  }

  const origen = req.get("origin");
  const referencia = req.get("referer");

  let urlOrigen;

  try {
    if (origen) {
      urlOrigen = new URL(origen);
    } else if (referencia) {
      urlOrigen = new URL(referencia);
    } else {
      return res.status(403).json({
        mensaje: "No se pudo verificar el origen de la solicitud.",
      });
    }
  } catch {
    return res.status(403).json({
      mensaje: "El origen de la solicitud no es válido.",
    });
  }

  const protocolo = req.protocol;
  const host = req.get("host");

  const origenEsperado = `${protocolo}://${host}`;

  if (urlOrigen.origin !== origenEsperado) {
    return res.status(403).json({
      mensaje: "Solicitud rechazada por motivos de seguridad.",
    });
  }

  next();
}
