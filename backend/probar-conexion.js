/* DOCUMENTACION SIGECIT
 * Archivo: backend/probar-conexion.js
 * Función: Permite comprobar la disponibilidad de la conexión con PostgreSQL.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { pool } from "./config/database.js";

async function probarConexion() {
  try {
    const resultado = await pool.query(`
            SELECT
                current_database() AS base_datos,
                NOW() AS fecha_servidor
        `);

    console.log("CONEXIÓN EXITOSA A POSTGRESQL");
    console.log("Base de datos:", resultado.rows[0].base_datos);
    console.log("Fecha del servidor:", resultado.rows[0].fecha_servidor);

    const tablas = await pool.query(`
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public'
            ORDER BY table_name
        `);

    console.log("\nTablas encontradas:");

    tablas.rows.forEach((tabla) => {
      console.log("-", tabla.table_name);
    });
  } catch (error) {
    console.error("ERROR DE CONEXIÓN:", error.message);

    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

probarConexion().catch(() => {
  console.error("Error inesperado durante la prueba de conexión.");
  process.exitCode = 1;
});
