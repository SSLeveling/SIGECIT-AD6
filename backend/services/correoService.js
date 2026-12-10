import nodemailer from "nodemailer";

// Mailjet para Render; Gmail SMTP para desarrollo local.
const usarMailjet = process.env.NODE_ENV === "production";

const transporter = usarMailjet
  ? null
  : nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 465),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });

async function enviarCorreo(destinatario, asunto, contenido) {
  if (usarMailjet) {
    const apiKey = process.env.MAILJET_API_KEY;
    const secretKey = process.env.MAILJET_SECRET_KEY;
    const remitente = process.env.MAILJET_FROM_EMAIL;

    if (!apiKey || !secretKey || !remitente) {
      throw new Error("Mailjet no está configurado correctamente.");
    }

    const credenciales = Buffer.from(`${apiKey}:${secretKey}`).toString(
      "base64",
    );

    const respuesta = await fetch("https://api.mailjet.com/v3.1/send", {
      method: "POST",
      headers: {
        Authorization: `Basic ${credenciales}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        Messages: [
          {
            From: {
              Email: remitente,
              Name: process.env.MAILJET_FROM_NAME || "SIGECIT",
            },
            To: [{ Email: destinatario }],
            Subject: asunto,
            TextPart: contenido,
          },
        ],
      }),
      signal: AbortSignal.timeout(15000),
    });

    const resultado = await respuesta.json();

    const mensaje = resultado.Messages?.[0];
    const aceptado = respuesta.ok && mensaje?.Status === "success";

    if (!aceptado) {
      console.error("Mailjet rechazó el envío:", {
        http: respuesta.status,
        mensaje:
          resultado.ErrorMessage ||
          resultado.ErrorInfo ||
          mensaje?.Errors?.map((e) => e.ErrorMessage).join("; ") ||
          "Respuesta de envío no aceptada",
      });

      throw new Error("No se pudo enviar el correo.");
    }

    return;
  }

  // Gmail SMTP en localhost.
  if (!process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
    throw new Error("Gmail SMTP no está configurado.");
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: destinatario,
    subject: asunto,
    text: contenido,
  });
}

// Verificación para cambios de correo desde Mi perfil.
export async function enviarCodigoVerificacion(correo, codigo) {
  const contenido = `
Hola:

Has solicitado un código de verificación para SIGECIT.

Tu código es: ${codigo}

Este código vence en 5 minutos.

Si no realizaste esta solicitud, ignora este mensaje.

Equipo SIGECIT
  `.trim();

  await enviarCorreo(correo, "SIGECIT - Código de verificación", contenido);
}

// Recuperación de contraseña.
export async function enviarCodigoRecuperacion(correo, codigo) {
  const contenido = `
Hola:

Se ha solicitado recuperar la contraseña de tu cuenta SIGECIT.

Tu código de verificación es: ${codigo}

Este código vencerá en 5 minutos.

Si no solicitaste la recuperación, ignora este mensaje.

Equipo SIGECIT
  `.trim();

  await enviarCorreo(correo, "SIGECIT - Recuperación de contraseña", contenido);
}
