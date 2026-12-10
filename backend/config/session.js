/* DOCUMENTACION SIGECIT
 * Archivo: backend/config/session.js
 * Función: Configura la persistencia de sesiones y las opciones de la cookie de autenticación.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import session from "express-session";
import connectPgSimple from "connect-pg-simple";

import { pool } from "./database.js";

const PgSession = connectPgSimple(session);

const produccion = process.env.NODE_ENV === "production";

if (!process.env.SESSION_SECRET) {
  throw new Error("Falta SESSION_SECRET en el archivo .env");
}

export const sessionMiddleware = session({
  store: new PgSession({
    pool,
    tableName: "sesiones",
    createTableIfMissing: true,
  }),

  name: "sigecit.sid",

  secret: process.env.SESSION_SECRET,

  resave: false,

  saveUninitialized: false,

  cookie: {
    httpOnly: true,
    secure: produccion,
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 2,
  },
});
