import { pool } from "../config/database.js";
import {
  randomInt,
  randomBytes,
  createHmac,
  timingSafeEqual,
} from "node:crypto";
import bcrypt from "bcrypt";
import { enviarCodigoRecuperacion } from "./correoService.js";

const MENSAJE_ENVIO =
  "Si existe una cuenta activa asociada a este correo, recibirás un código de verificación. Revisa también la carpeta de spam.";
function huella(texto) {
  const secreto = process.env.CODIGOS_SECRET;

  if (!secreto || secreto.length < 32) {
    throw new Error("CODIGOS_SECRET no está configurado correctamente.");
  }

  return createHmac("sha256", secreto).update(texto).digest("hex");
}

function compararHuellas(a, b) {
  if (
    typeof a !== "string" ||
    typeof b !== "string" ||
    !/^[a-f0-9]{64}$/.test(a) ||
    !/^[a-f0-9]{64}$/.test(b)
  ) {
    return false;
  }

  return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}

async function buscarUsuario(correo) {
  const resultado = await pool.query(
    `SELECT id_usuario, correo, estado
     FROM usuarios
     WHERE LOWER(correo) = LOWER($1)
     LIMIT 1`,
    [correo],
  );

  return resultado.rows[0] || null;
}

export async function solicitarRecuperacion(correo) {
  const usuario = await buscarUsuario(correo);

  if (!usuario || usuario.estado !== "activo") {
    return { mensaje: MENSAJE_ENVIO };
  }

  const codigo = String(randomInt(0, 1000000)).padStart(6, "0");
  const codigoHash = huella(`recuperacion:${usuario.id_usuario}:${codigo}`);

  const resultado = await pool.query(
    `INSERT INTO recuperacion_codigos (
       id_usuario, codigo_hash, intentos, expira_en,
       verificado_hasta, token_hash, ultimo_envio
     )
     VALUES (
       $1, $2, 0, NOW() + INTERVAL '5 minutes',
       NULL, NULL, NOW()
     )
     ON CONFLICT (id_usuario)
     DO UPDATE SET
       codigo_hash = EXCLUDED.codigo_hash,
       intentos = 0,
       expira_en = EXCLUDED.expira_en,
       verificado_hasta = NULL,
       token_hash = NULL,
       ultimo_envio = NOW(),
       actualizado_en = NOW()
     WHERE recuperacion_codigos.ultimo_envio
       <= NOW() - INTERVAL '60 seconds'
     RETURNING id_usuario`,
    [usuario.id_usuario, codigoHash],
  );

  // Evitar envíos reiterados durante el período de espera.
  if (!resultado.rowCount) {
    return { mensaje: MENSAJE_ENVIO };
  }

  try {
    await enviarCodigoRecuperacion(usuario.correo, codigo);
  } catch (error) {
    console.error("Error SMTP de recuperación:", error.message);

    // Invalidar únicamente el código cuyo envío falló.
    await pool.query(
      `DELETE FROM recuperacion_codigos
       WHERE id_usuario = $1 AND codigo_hash = $2`,
      [usuario.id_usuario, codigoHash],
    );

    // No revelar información sobre la cuenta.
  }

  return { mensaje: MENSAJE_ENVIO };
}

export async function validarCodigoRecuperacion(correo, codigo) {
  const usuario = await buscarUsuario(correo);

  if (!usuario || usuario.estado !== "activo") {
    return {
      estado: 400,
      mensaje: "Código incorrecto o expirado.",
    };
  }

  const cliente = await pool.connect();

  try {
    await cliente.query("BEGIN");

    const resultado = await cliente.query(
      `SELECT *
       FROM recuperacion_codigos
       WHERE id_usuario = $1
       FOR UPDATE`,
      [usuario.id_usuario],
    );

    const solicitud = resultado.rows[0];

    if (
      !solicitud ||
      solicitud.intentos >= 5 ||
      new Date(solicitud.expira_en).getTime() <= Date.now()
    ) {
      await cliente.query("COMMIT");
      return {
        estado: 400,
        mensaje: "Código incorrecto o expirado.",
      };
    }

    const codigoHash = huella(`recuperacion:${usuario.id_usuario}:${codigo}`);

    if (!compararHuellas(solicitud.codigo_hash, codigoHash)) {
      await cliente.query(
        `UPDATE recuperacion_codigos
         SET intentos = intentos + 1,
             actualizado_en = NOW()
         WHERE id_usuario = $1`,
        [usuario.id_usuario],
      );

      await cliente.query("COMMIT");

      return {
        estado: 400,
        mensaje: "Código incorrecto o expirado.",
      };
    }

    // Token temporal para autorizar el cambio de contraseña.
    const token = randomBytes(32).toString("hex");

    await cliente.query(
      `UPDATE recuperacion_codigos
       SET token_hash = $2,
           verificado_hasta = NOW() + INTERVAL '10 minutes',
           intentos = 0,
           actualizado_en = NOW()
       WHERE id_usuario = $1`,
      [usuario.id_usuario, huella(`token:${token}`)],
    );

    await cliente.query("COMMIT");

    return {
      estado: 200,
      mensaje: "Código verificado correctamente.",
      token,
    };
  } catch (error) {
    await cliente.query("ROLLBACK");
    throw error;
  } finally {
    cliente.release();
  }
}

export async function restablecerContrasena(correo, token, nuevaContrasena) {
  const usuario = await buscarUsuario(correo);

  if (!usuario || usuario.estado !== "activo") {
    return {
      estado: 400,
      mensaje: "La solicitud de recuperación no es válida.",
    };
  }

  const cliente = await pool.connect();

  try {
    await cliente.query("BEGIN");

    const resultado = await cliente.query(
      `SELECT token_hash, verificado_hasta
       FROM recuperacion_codigos
       WHERE id_usuario = $1
       FOR UPDATE`,
      [usuario.id_usuario],
    );

    const solicitud = resultado.rows[0];

    if (
      !solicitud?.token_hash ||
      !solicitud.verificado_hasta ||
      new Date(solicitud.verificado_hasta).getTime() <= Date.now() ||
      !compararHuellas(solicitud.token_hash, huella(`token:${token}`))
    ) {
      await cliente.query("COMMIT");

      return {
        estado: 400,
        mensaje: "La verificación ha expirado. Solicita otro código.",
      };
    }

    const anterior = await cliente.query(
      `SELECT contrasena_hash
       FROM usuarios
       WHERE id_usuario = $1 AND estado = 'activo'
       FOR UPDATE`,
      [usuario.id_usuario],
    );

    if (!anterior.rowCount) {
      await cliente.query("COMMIT");
      return {
        estado: 403,
        mensaje: "La cuenta no está disponible.",
      };
    }

    const repetida = await bcrypt.compare(
      nuevaContrasena,
      anterior.rows[0].contrasena_hash,
    );

    if (repetida) {
      await cliente.query("COMMIT");
      return {
        estado: 400,
        mensaje: "La nueva contraseña debe ser diferente a la anterior.",
      };
    }

    const hash = await bcrypt.hash(nuevaContrasena, 12);

    await cliente.query(
      `UPDATE usuarios
      SET contrasena_hash = $1,
      sesion_version = sesion_version + 1
      WHERE id_usuario = $2`,
      [hash, usuario.id_usuario],
    );

    await cliente.query(
      `DELETE FROM recuperacion_codigos
       WHERE id_usuario = $1`,
      [usuario.id_usuario],
    );

    await cliente.query("COMMIT");

    return {
      estado: 200,
      mensaje: "Contraseña restablecida correctamente.",
    };
  } catch (error) {
    await cliente.query("ROLLBACK");
    throw error;
  } finally {
    cliente.release();
  }
}
