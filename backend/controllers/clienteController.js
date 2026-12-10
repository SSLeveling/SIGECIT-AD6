/* DOCUMENTACION SIGECIT
 * Archivo: backend/controllers/clienteController.js
 * Función: Recibe las peticiones HTTP de gestión de clientes, valida datos y prepara las respuestas.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import {
  registrarCliente,
  obtenerClientes,
  obtenerClientePorId,
  actualizarCliente,
  cambiarEstadoCliente,
  eliminarCliente,
} from "../services/clienteService.js";

// =====================================
// VALIDAR CÉDULA ECUATORIANA
// =====================================

function validarCedula(cedula) {
  if (typeof cedula !== "string") return false;

  if (!/^\d{10}$/.test(cedula)) return false;

  const provincia = Number(cedula.substring(0, 2));
  const tercerDigito = Number(cedula[2]);

  if (provincia < 1 || provincia > 24) return false;
  if (tercerDigito >= 6) return false;

  const coeficientes = [2, 1, 2, 1, 2, 1, 2, 1, 2];

  let suma = 0;

  for (let i = 0; i < 9; i++) {
    let resultado = Number(cedula[i]) * coeficientes[i];

    if (resultado >= 10) {
      resultado -= 9;
    }

    suma += resultado;
  }

  const digitoVerificador = (10 - (suma % 10)) % 10;

  return digitoVerificador === Number(cedula[9]);
}

// =====================================
// VALIDAR NOMBRE Y APELLIDO
// =====================================

function validarNombre(texto) {
  if (typeof texto !== "string") return false;

  const limpio = texto.trim();

  return (
    limpio.length >= 2 &&
    limpio.length <= 50 &&
    /^[\p{L}]+(?:['’-][\p{L}]+)*$/u.test(limpio)
  );
}

// =====================================
// VALIDAR CORREO
// =====================================

function validarCorreo(correo) {
  if (typeof correo !== "string") return false;

  if (correo.length > 150) return false;

  return /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(correo);
}

// =====================================
// VALIDAR TELÉFONO ECUATORIANO
// =====================================

function validarTelefono(telefono) {
  if (typeof telefono !== "string") return false;

  // Celular ecuatoriano: 09 + 8 dígitos
  return /^09\d{8}$/.test(telefono);
}

// =====================================
// REGISTRAR CLIENTE
// =====================================

export async function crearCliente(req, res) {
  try {
    const { nombre, apellido, cedula, correo, telefono, direccion } =
      req.body ?? {};

    if (
      typeof nombre !== "string" ||
      typeof apellido !== "string" ||
      typeof cedula !== "string" ||
      typeof correo !== "string" ||
      typeof telefono !== "string" ||
      typeof direccion !== "string"
    ) {
      return res.status(400).json({
        mensaje: "Todos los campos son obligatorios.",
      });
    }

    const datos = {
      nombre: nombre.trim(),
      apellido: apellido.trim(),
      cedula: cedula.trim(),
      correo: correo.trim().toLowerCase(),
      telefono: telefono.trim(),
      direccion: direccion.trim(),
    };

    if (!validarNombre(datos.nombre) || !validarNombre(datos.apellido)) {
      return res.status(400).json({
        mensaje: "Ingresa un nombre y apellido válidos, sin números.",
      });
    }

    if (!validarCedula(datos.cedula)) {
      return res.status(400).json({
        mensaje: "La cédula ecuatoriana no es válida.",
      });
    }

    if (!validarCorreo(datos.correo)) {
      return res.status(400).json({
        mensaje: "Ingresa un correo electrónico válido.",
      });
    }

    if (!validarTelefono(datos.telefono)) {
      return res.status(400).json({
        mensaje: "Ingresa un celular ecuatoriano válido de 10 dígitos.",
      });
    }

    if (datos.direccion.length < 5 || datos.direccion.length > 200) {
      return res.status(400).json({
        mensaje: "La dirección debe tener entre 5 y 200 caracteres.",
      });
    }

    const cliente = await registrarCliente(datos);

    return res.status(201).json({
      mensaje: "Cliente registrado correctamente.",
      cliente,
    });
  } catch (error) {
    if (error.code === "23505") {
      if (error.constraint === "ux_clientes_correo") {
        return res.status(409).json({
          mensaje: "El correo electrónico ya está registrado por otro cliente.",
        });
      }

      if (error.constraint === "clientes_cedula_key") {
        return res.status(409).json({
          mensaje: "Ya existe un cliente registrado con esa cédula.",
        });
      }

      console.error("Restricción duplicada:", error.constraint);

      return res.status(409).json({
        mensaje: "Ya existe un cliente con alguno de los datos ingresados.",
      });
    }

    console.error("Error al registrar cliente:", error);

    return res.status(500).json({
      mensaje: "No fue posible registrar el cliente.",
    });
  }
}

// =====================================
// CONSULTAR TODOS LOS CLIENTES
// =====================================

export async function listarClientes(req, res) {
  try {
    const clientes = await obtenerClientes();

    return res.status(200).json({
      mensaje: "Clientes consultados correctamente.",
      total: clientes.length,
      clientes,
    });
  } catch (error) {
    console.error("Error al consultar clientes:", error);

    return res.status(500).json({
      mensaje: "No fue posible consultar los clientes.",
    });
  }
}

// =====================================
// CONSULTAR CLIENTE POR ID
// =====================================

export async function consultarCliente(req, res) {
  try {
    const { id } = req.params;

    // El ID debe ser un entero positivo
    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        mensaje: "El identificador del cliente no es válido.",
      });
    }

    const cliente = await obtenerClientePorId(id);

    if (!cliente) {
      return res.status(404).json({
        mensaje: "Cliente no encontrado.",
      });
    }

    return res.status(200).json({
      mensaje: "Cliente consultado correctamente.",
      cliente,
    });
  } catch (error) {
    console.error("Error al consultar cliente:", error);

    return res.status(500).json({
      mensaje: "No fue posible consultar el cliente.",
    });
  }
}

// =====================================
// ACTUALIZAR CLIENTE
// =====================================

export async function editarCliente(req, res) {
  try {
    const { id } = req.params;

    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        mensaje: "El identificador del cliente no es válido.",
      });
    }

    const { nombre, apellido, cedula, correo, telefono, direccion } =
      req.body ?? {};

    if (
      typeof nombre !== "string" ||
      typeof apellido !== "string" ||
      typeof cedula !== "string" ||
      typeof correo !== "string" ||
      typeof telefono !== "string" ||
      typeof direccion !== "string"
    ) {
      return res.status(400).json({
        mensaje: "Todos los campos son obligatorios.",
      });
    }

    const datos = {
      nombre: nombre.trim(),
      apellido: apellido.trim(),
      cedula: cedula.trim(),
      correo: correo.trim().toLowerCase(),
      telefono: telefono.trim(),
      direccion: direccion.trim(),
    };

    if (!validarNombre(datos.nombre) || !validarNombre(datos.apellido)) {
      return res.status(400).json({
        mensaje: "Ingresa un nombre y apellido válidos, sin números.",
      });
    }

    if (!validarCedula(datos.cedula)) {
      return res.status(400).json({
        mensaje: "La cédula ecuatoriana no es válida.",
      });
    }

    if (!validarCorreo(datos.correo)) {
      return res.status(400).json({
        mensaje: "Ingresa un correo electrónico válido.",
      });
    }

    if (!validarTelefono(datos.telefono)) {
      return res.status(400).json({
        mensaje: "Ingresa un celular ecuatoriano válido de 10 dígitos.",
      });
    }

    if (datos.direccion.length < 5 || datos.direccion.length > 200) {
      return res.status(400).json({
        mensaje: "La dirección debe tener entre 5 y 200 caracteres.",
      });
    }

    const cliente = await actualizarCliente(id, datos);

    if (!cliente) {
      return res.status(404).json({
        mensaje: "Cliente no encontrado.",
      });
    }

    return res.status(200).json({
      mensaje: "Cliente actualizado correctamente.",
      cliente,
    });
  } catch (error) {
    if (error.code === "23505") {
      if (error.constraint === "ux_clientes_correo") {
        return res.status(409).json({
          mensaje: "El correo electrónico ya está registrado por otro cliente.",
        });
      }

      if (error.constraint === "clientes_cedula_key") {
        return res.status(409).json({
          mensaje: "Ya existe un cliente registrado con esa cédula.",
        });
      }

      console.error("Restricción duplicada:", error.constraint);

      return res.status(409).json({
        mensaje: "Ya existe un cliente con alguno de los datos ingresados.",
      });
    }

    console.error("Error al actualizar cliente:", error);

    return res.status(500).json({
      mensaje: "No fue posible actualizar el cliente.",
    });
  }
}

// =====================================
// CAMBIAR ESTADO DEL CLIENTE
// =====================================

export async function modificarEstadoCliente(req, res) {
  try {
    const { id } = req.params;
    const { estado } = req.body ?? {};

    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        mensaje: "El identificador del cliente no es válido.",
      });
    }

    if (!["activo", "inactivo"].includes(estado)) {
      return res.status(400).json({
        mensaje: "El estado debe ser activo o inactivo.",
      });
    }

    const cliente = await cambiarEstadoCliente(id, estado);

    if (!cliente) {
      return res.status(404).json({
        mensaje: "Cliente no encontrado.",
      });
    }

    return res.status(200).json({
      mensaje: "Estado del cliente actualizado correctamente.",
      cliente,
    });
  } catch (error) {
    console.error("Error al cambiar estado:", error);

    return res.status(500).json({
      mensaje: "No fue posible cambiar el estado del cliente.",
    });
  }
}

export async function borrarCliente(req, res) {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        mensaje: "El ID del cliente no es válido.",
      });
    }

    const clienteEliminado = await eliminarCliente(id);

    if (!clienteEliminado) {
      return res.status(404).json({
        mensaje: "El cliente no existe.",
      });
    }

    return res.status(200).json({
      mensaje: "Cliente eliminado correctamente.",
      cliente: clienteEliminado,
    });
  } catch (error) {
    // El cliente tiene registros relacionados en PostgreSQL
    if (error.code === "23001" || error.code === "23503") {
      return res.status(409).json({
        mensaje:
          "No se puede eliminar este cliente porque tiene citas asociadas. Puedes desactivarlo.",
      });
    }

    console.error("Error al eliminar cliente:", error);

    return res.status(500).json({
      mensaje: "No fue posible eliminar el cliente.",
    });
  }
}
