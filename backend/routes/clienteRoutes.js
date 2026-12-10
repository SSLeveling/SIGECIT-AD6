/* DOCUMENTACION SIGECIT
 * Archivo: backend/routes/clienteRoutes.js
 * Función: Declara las rutas HTTP de gestión de clientes y enlaza sus controladores.
 * Nota: mantener las validaciones y la autorización en el servidor.
 */

import { Router } from "express";

import {
  crearCliente,
  listarClientes,
  consultarCliente,
  editarCliente,
  modificarEstadoCliente,
  borrarCliente,
} from "../controllers/clienteController.js";

import {
  verificarAutenticacion,
  permitirRoles,
} from "../middlewares/authMiddleware.js";

const router = Router();

// Todas las rutas requieren autenticación
router.use(verificarAutenticacion);

// Solamente administrador y empleado
router.use(permitirRoles("administrador", "empleado"));

// Registrar cliente
router.post("/", crearCliente);

// Consultar todos los clientes
router.get("/", listarClientes);

// Consultar un cliente por ID
router.get("/:id", consultarCliente);

// Actualizar información de un cliente
router.put("/:id", editarCliente);

// Activar o desactivar un cliente
router.patch("/:id/estado", modificarEstadoCliente);

router.delete(
  "/:id",
  verificarAutenticacion,
  permitirRoles("administrador"),
  borrarCliente,
);

export default router;
