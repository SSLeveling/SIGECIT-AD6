import { pool } from "../config/database.js";
import { randomInt, createHmac, timingSafeEqual } from "node:crypto";
import { enviarCodigoVerificacion } from "./correoService.js";

const EXPIRACION = 5 * 60 * 1000;
const ESPERA = 60 * 1000;
const MAX_INTENTOS = 5;
const VIGENCIA_PRIMER_PASO = 15 * 60 * 1000;

function generarCodigo() {
  return String(randomInt(0, 1000000)).padStart(6, "0");
}

function hashCodigo(idUsuario, etapa, codigo) {
  const secreto = process.env.CODIGOS_SECRET;

  if (!secreto || secreto.length < 32) {
    throw new Error("CODIGOS_SECRET no está configurado.");
  }

  return createHmac("sha256", secreto)
    .update(`${idUsuario}:${etapa}:${codigo}`)
    .digest("hex");
}

function codigoCoincide(guardado, calculado) {
  if (!guardado) return false;

  const a = Buffer.from(guardado, "hex");
  const b = Buffer.from(calculado, "hex");

  return a.length === b.length && timingSafeEqual(a, b);
}

function fallo(estado, mensaje) {
  return { estado, mensaje };
}

async function transaccion(operacion) {
  const cliente = await pool.connect();

  try {
    await cliente.query("BEGIN");
    const resultado = await operacion(cliente);
    await cliente.query("COMMIT");
    return resultado;
  } catch (error) {
    await cliente.query("ROLLBACK");
    throw error;
  } finally {
    cliente.release();
  }
}

async function registrarIntento(cliente, idUsuario) {
  await cliente.query(
    `UPDATE verificaciones_correo
     SET intentos = intentos + 1,
         actualizado_en = NOW()
     WHERE id_usuario = $1`,
    [idUsuario],
  );
}

export async function solicitarCodigoActual(idUsuario) {
  return transaccion(async (cliente) => {
    const resultado = await cliente.query(
      `SELECT id_usuario, correo
       FROM usuarios
       WHERE id_usuario = $1 AND estado = 'activo'
       FOR UPDATE`,
      [idUsuario],
    );

    const usuario = resultado.rows[0];

    if (!usuario) {
      return fallo(403, "La cuenta no está activa.");
    }

    const anterior = await cliente.query(
      `SELECT *
       FROM verificaciones_correo
       WHERE id_usuario = $1
       FOR UPDATE`,
      [idUsuario],
    );

    const solicitud = anterior.rows[0];

    if (
      solicitud?.ultimo_envio &&
      Date.now() - new Date(solicitud.ultimo_envio).getTime() < ESPERA
    ) {
      return fallo(429, "Espera un minuto antes de solicitar otro código.");
    }

    const codigo = generarCodigo();

    await cliente.query(
      `INSERT INTO verificaciones_correo (
         id_usuario, correo_actual, etapa, codigo_hash,
         intentos, expira_en, ultimo_envio
       )
       VALUES ($1, $2, 'actual', $3, 0, NOW() + INTERVAL '5 minutes', NOW())
       ON CONFLICT (id_usuario)
       DO UPDATE SET
         correo_actual = EXCLUDED.correo_actual,
         correo_nuevo = NULL,
         etapa = 'actual',
         codigo_hash = EXCLUDED.codigo_hash,
         intentos = 0,
         expira_en = EXCLUDED.expira_en,
         verificado_hasta = NULL,
         ultimo_envio = NOW(),
         actualizado_en = NOW()`,
      [idUsuario, usuario.correo, hashCodigo(idUsuario, "actual", codigo)],
    );

    await enviarCodigoVerificacion(usuario.correo, codigo);

    return {
      estado: 200,
      mensaje: "Enviamos un código a tu correo actual.",
    };
  });
}

export async function verificarCodigoActual(idUsuario, codigo) {
  return transaccion(async (cliente) => {
    const resultado = await cliente.query(
      `SELECT *
       FROM verificaciones_correo
       WHERE id_usuario = $1
       FOR UPDATE`,
      [idUsuario],
    );

    const solicitud = resultado.rows[0];

    if (!solicitud || solicitud.etapa !== "actual") {
      return fallo(409, "Primero solicita un código.");
    }

    if (solicitud.intentos >= MAX_INTENTOS) {
      return fallo(429, "Demasiados intentos. Solicita otro código.");
    }

    if (new Date(solicitud.expira_en).getTime() <= Date.now()) {
      return fallo(410, "El código ha expirado.");
    }

    const valido = codigoCoincide(
      solicitud.codigo_hash,
      hashCodigo(idUsuario, "actual", codigo),
    );

    if (!valido) {
      await registrarIntento(cliente, idUsuario);
      return fallo(400, "Código incorrecto.");
    }

    await cliente.query(
      `UPDATE verificaciones_correo
       SET etapa = 'actual_verificado',
           codigo_hash = NULL,
           intentos = 0,
           verificado_hasta = NOW() + INTERVAL '15 minutes',
           actualizado_en = NOW()
       WHERE id_usuario = $1`,
      [idUsuario],
    );

    return {
      estado: 200,
      mensaje: "Correo actual verificado correctamente.",
    };
  });
}

export async function solicitarCodigoNuevo(idUsuario, correoNuevo) {
  return transaccion(async (cliente) => {
    const resultado = await cliente.query(
      `SELECT *
       FROM verificaciones_correo
       WHERE id_usuario = $1
       FOR UPDATE`,
      [idUsuario],
    );

    const solicitud = resultado.rows[0];

    if (
      !solicitud ||
      !["actual_verificado", "nuevo"].includes(solicitud.etapa) ||
      !solicitud.verificado_hasta ||
      new Date(solicitud.verificado_hasta).getTime() <= Date.now()
    ) {
      return fallo(403, "Primero verifica nuevamente el correo actual.");
    }

    const actual = await cliente.query(
      `SELECT correo, estado FROM usuarios WHERE id_usuario = $1`,
      [idUsuario],
    );

    if (
      actual.rows[0]?.estado !== "activo" ||
      actual.rows[0]?.correo !== solicitud.correo_actual
    ) {
      return fallo(409, "Los datos de la cuenta han cambiado.");
    }

    if (correoNuevo === solicitud.correo_actual) {
      return fallo(400, "El nuevo correo debe ser diferente al actual.");
    }

    const usado = await cliente.query(
      `SELECT 1 FROM usuarios
       WHERE LOWER(correo) = LOWER($1)
         AND id_usuario <> $2 LIMIT 1`,
      [correoNuevo, idUsuario],
    );

    if (usado.rowCount) {
      return fallo(409, "El correo nuevo ya está registrado.");
    }

    if (
      solicitud.ultimo_envio &&
      Date.now() - new Date(solicitud.ultimo_envio).getTime() < ESPERA
    ) {
      return fallo(429, "Espera un minuto antes de solicitar otro código.");
    }

    const codigo = generarCodigo();

    await cliente.query(
      `UPDATE verificaciones_correo
       SET etapa = 'nuevo',
           correo_nuevo = $2,
           codigo_hash = $3,
           intentos = 0,
           expira_en = NOW() + INTERVAL '5 minutes',
           ultimo_envio = NOW(),
           actualizado_en = NOW()
       WHERE id_usuario = $1`,
      [idUsuario, correoNuevo, hashCodigo(idUsuario, "nuevo", codigo)],
    );

    await enviarCodigoVerificacion(correoNuevo, codigo);

    return {
      estado: 200,
      mensaje: "Enviamos un código al correo nuevo.",
    };
  });
}

export async function confirmarCorreoNuevo(idUsuario, codigo) {
  try {
    return await transaccion(async (cliente) => {
      const resultado = await cliente.query(
        `SELECT *
         FROM verificaciones_correo
         WHERE id_usuario = $1
         FOR UPDATE`,
        [idUsuario],
      );

      const solicitud = resultado.rows[0];

      if (!solicitud || solicitud.etapa !== "nuevo") {
        return fallo(409, "Primero solicita el código del correo nuevo.");
      }

      if (solicitud.intentos >= MAX_INTENTOS) {
        return fallo(429, "Demasiados intentos. Inicia otra verificación.");
      }

      if (
        new Date(solicitud.expira_en).getTime() <= Date.now() ||
        new Date(solicitud.verificado_hasta).getTime() <= Date.now()
      ) {
        return fallo(410, "La verificación ha expirado.");
      }

      const valido = codigoCoincide(
        solicitud.codigo_hash,
        hashCodigo(idUsuario, "nuevo", codigo),
      );

      if (!valido) {
        await registrarIntento(cliente, idUsuario);
        return fallo(400, "Código incorrecto.");
      }

      const actualizado = await cliente.query(
        `UPDATE usuarios
         SET correo = $1
         WHERE id_usuario = $2
           AND correo = $3
           AND estado = 'activo'
         RETURNING id_usuario, correo`,
        [solicitud.correo_nuevo, idUsuario, solicitud.correo_actual],
      );

      if (!actualizado.rowCount) {
        return fallo(409, "Los datos de la cuenta han cambiado.");
      }

      await cliente.query(
        `DELETE FROM verificaciones_correo WHERE id_usuario = $1`,
        [idUsuario],
      );

      return {
        estado: 200,
        mensaje: "Correo electrónico actualizado correctamente.",
        correo: actualizado.rows[0].correo,
      };
    });
  } catch (error) {
    if (error.code === "23505") {
      return fallo(409, "El nuevo correo ya está registrado.");
    }
    throw error;
  }
}
