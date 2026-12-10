/* DOCUMENTACION SIGECIT
 * Archivo: backend/config/database.js
 * Función: Configura la conexión compartida con PostgreSQL Neon mediante el pool de consultas.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import pg from "pg";
import "dotenv/config";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("Falta DATABASE_URL en el archivo .env");
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,

  max: 5,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 300000,
});

pool.on("error", (error) => {
  console.error("Error en una conexión PostgreSQL inactiva:", error.message);
});
