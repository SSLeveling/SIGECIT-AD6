import { pool } from "../config/database.js";

// =====================================
// REGISTRAR CLIENTE
// =====================================

export async function registrarCliente(cliente) {
  const { nombre, apellido, cedula, correo, telefono, direccion } = cliente;

  const consulta = `
        INSERT INTO clientes (
            nombre,
            apellido,
            cedula,
            correo,
            telefono,
            direccion,
            estado
        )
        VALUES ($1, $2, $3, $4, $5, $6, 'activo')
        RETURNING
            id_cliente,
            nombre,
            apellido,
            cedula,
            correo,
            telefono,
            direccion,
            estado
    `;

  const valores = [nombre, apellido, cedula, correo, telefono, direccion];

  const resultado = await pool.query(consulta, valores);

  return resultado.rows[0];
}

// =====================================
// CONSULTAR TODOS LOS CLIENTES
// =====================================

export async function obtenerClientes() {
  const consulta = `
        SELECT
            id_cliente,
            nombre,
            apellido,
            cedula,
            correo,
            telefono,
            direccion,
            estado,
            fecha_registro
        FROM clientes
        ORDER BY id_cliente DESC
    `;

  const resultado = await pool.query(consulta);

  return resultado.rows;
}

// =====================================
// CONSULTAR CLIENTE POR ID
// =====================================

export async function obtenerClientePorId(id) {
  const consulta = `
        SELECT
            id_cliente,
            nombre,
            apellido,
            cedula,
            correo,
            telefono,
            direccion,
            estado,
            fecha_registro
        FROM clientes
        WHERE id_cliente = $1
    `;

  const resultado = await pool.query(consulta, [id]);

  return resultado.rows[0] || null;
}

// =====================================
// ACTUALIZAR CLIENTE
// =====================================

export async function actualizarCliente(id, cliente) {
  const { nombre, apellido, cedula, correo, telefono, direccion } = cliente;

  const consulta = `
        UPDATE clientes
        SET
            nombre = $1,
            apellido = $2,
            cedula = $3,
            correo = $4,
            telefono = $5,
            direccion = $6
        WHERE id_cliente = $7
        RETURNING
            id_cliente,
            nombre,
            apellido,
            cedula,
            correo,
            telefono,
            direccion,
            estado
    `;

  const valores = [nombre, apellido, cedula, correo, telefono, direccion, id];

  const resultado = await pool.query(consulta, valores);

  return resultado.rows[0] || null;
}

// =====================================
// CAMBIAR ESTADO DEL CLIENTE
// =====================================

export async function cambiarEstadoCliente(id, estado) {
  const consulta = `
        UPDATE clientes
        SET estado = $1
        WHERE id_cliente = $2
        RETURNING
            id_cliente,
            nombre,
            apellido,
            estado
    `;

  const resultado = await pool.query(consulta, [estado, id]);

  return resultado.rows[0] || null;
}

export async function eliminarCliente(id_cliente) {
  const resultado = await pool.query(
    `
      DELETE FROM clientes
      WHERE id_cliente = $1
      RETURNING id_cliente, nombre, apellido
    `,
    [id_cliente],
  );

  return resultado.rows[0] || null;
}
