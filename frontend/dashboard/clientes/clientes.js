if (window.self !== window.top) {
  document.documentElement.classList.add("modo-integrado");

  document.addEventListener("DOMContentLoaded", () => {
    document.body.classList.add("modo-integrado");
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  // =====================================
  // ELEMENTOS DEL MÓDULO
  // =====================================

  const dashboard = document.getElementById("dashboard");
  const cargando = document.getElementById("cargando");

  const nombreSidebar = document.getElementById("nombreSidebar");
  const rolSidebar = document.getElementById("rolSidebar");

  const tablaClientes = document.getElementById("tablaClientes");
  const buscarCliente = document.getElementById("buscarCliente");
  const mensajeClientes = document.getElementById("mensajeClientes");

  const modal = document.getElementById("modalCliente");
  const formulario = document.getElementById("formularioCliente");
  const tituloModal = document.getElementById("tituloModal");
  const mensajeFormulario = document.getElementById("mensajeFormulario");

  const botonNuevo = document.getElementById("nuevoCliente");
  const botonCerrarModal = document.getElementById("cerrarModal");
  const botonCancelar = document.getElementById("cancelarCliente");
  const botonGuardar = document.getElementById("guardarCliente");
  const botonCerrarSesion = document.getElementById("cerrarSesion");

  let clientes = [];
  let clienteEditando = null;
  let rolUsuarioActual = null;
  let paginaActualClientes = 1;
  const registrosPorPaginaClientes = 10;

  // =====================================
  // ICONOS
  // =====================================

  function actualizarIconos() {
    if (window.lucide) {
      lucide.createIcons();
    }
  }

  actualizarIconos();

  const modalConfirmacionCliente = document.getElementById(
    "modalConfirmacionCliente",
  );
  const textoConfirmacionCliente = document.getElementById(
    "textoConfirmacionCliente",
  );
  const cerrarConfirmacionCliente = document.getElementById(
    "cerrarConfirmacionCliente",
  );
  const cancelarConfirmacionCliente = document.getElementById(
    "cancelarConfirmacionCliente",
  );
  const aceptarConfirmacionCliente = document.getElementById(
    "aceptarConfirmacionCliente",
  );

  let resolverConfirmacionCliente = null;

  function abrirConfirmacionCliente(mensaje) {
    textoConfirmacionCliente.textContent = mensaje;
    modalConfirmacionCliente.hidden = false;

    actualizarIconos();

    aceptarConfirmacionCliente.focus();

    return new Promise((resolve) => {
      resolverConfirmacionCliente = resolve;
    });
  }

  function cerrarModalConfirmacionCliente(confirmado = false) {
    modalConfirmacionCliente.hidden = true;

    if (resolverConfirmacionCliente) {
      resolverConfirmacionCliente(confirmado);
      resolverConfirmacionCliente = null;
    }
  }

  cerrarConfirmacionCliente.addEventListener("click", () => {
    cerrarModalConfirmacionCliente(false);
  });

  cancelarConfirmacionCliente.addEventListener("click", () => {
    cerrarModalConfirmacionCliente(false);
  });

  aceptarConfirmacionCliente.addEventListener("click", () => {
    cerrarModalConfirmacionCliente(true);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modalConfirmacionCliente.hidden) {
      cerrarModalConfirmacionCliente(false);
    }
  });

  // =====================================
  // MENSAJES
  // =====================================

  function mostrarMensaje(elemento, texto, exito = false) {
    elemento.textContent = texto;

    elemento.classList.remove("mensaje-exito", "mensaje-error");
    elemento.classList.add(exito ? "mensaje-exito" : "mensaje-error");

    // Mantener las validaciones dentro del formulario
    if (elemento !== mensajeClientes || !texto) return;

    // Mostrar mensajes generales como notificaciones flotantes
    if (window.parent !== window) {
      window.parent.postMessage(
        {
          tipo: "NOTIFICACION_SIGECIT",
          texto,
          exito,
        },
        window.location.origin,
      );

      elemento.textContent = "";
    }
  }

  // =====================================
  // VERIFICAR SESIÓN
  // =====================================

  try {
    const respuesta = await fetch("/api/auth/mi-sesion", {
      credentials: "same-origin",
      cache: "no-store",
    });

    if (!respuesta.ok) {
      window.location.replace("../../index.html");
      return;
    }

    const datos = await respuesta.json();
    const usuario = datos.usuario;

    if (!usuario || !["administrador", "empleado"].includes(usuario.rol)) {
      window.location.replace("../../index.html");
      return;
    }
    rolUsuarioActual = usuario.rol;

    nombreSidebar.textContent = usuario.nombre;
    rolSidebar.textContent = usuario.rol;

    document.querySelectorAll(".solo-admin").forEach((opcion) => {
      opcion.hidden = usuario.rol !== "administrador";
    });

    // Primero obtener los datos y luego mostrar el módulo
    await cargarClientes();

    // Mostrar el contenido únicamente cuando esté listo
    dashboard.hidden = false;
    cargando.hidden = true;

    actualizarIconos();
  } catch (error) {
    console.error("Error al cargar el módulo de Clientes:", error);

    if (window.self !== window.top) {
      window.parent.postMessage(
        { tipo: "SIGECIT_ERROR_CLIENTES" },
        window.location.origin,
      );
    } else {
      alert("No se pudo cargar Clientes. Revisa la consola.");
    }

    return;
  }

  // =====================================
  // CONSULTAR CLIENTES
  // =====================================

  async function cargarClientes() {
    const respuesta = await fetch("/api/clientes", {
      credentials: "same-origin",
      cache: "no-store",
    });

    if (!respuesta.ok) {
      throw new Error("No fue posible consultar los clientes.");
    }

    const datos = await respuesta.json();

    clientes = Array.isArray(datos.clientes) ? datos.clientes : [];

    mostrarClientes();
  }

  function animarEntrada() {
    const contenido = document.querySelector("#dashboard .main-content");
    if (!contenido) return;

    contenido.style.animation = "none";
    void contenido.offsetWidth;
    contenido.style.animation = "entradaSuave 0.45s ease-out both";
  }

  // =====================================
  // ACTUALIZACIÓN SILENCIOSA DESDE DASHBOARD
  // =====================================

  window.addEventListener("message", async (event) => {
    if (event.origin !== window.location.origin) return;
    if (event.source !== window.parent) return;
    if (event.data?.tipo !== "ACTUALIZAR_CLIENTES") return;
    animarEntrada();
    try {
      await cargarClientes();
    } catch (error) {
      console.error("Error al actualizar clientes:", error);
    }
  });

  document.getElementById("anteriorClientes").addEventListener("click", () => {
    paginaActualClientes--;
    mostrarClientes();
  });

  document.getElementById("siguienteClientes").addEventListener("click", () => {
    paginaActualClientes++;
    mostrarClientes();
  });

  function actualizarPaginacionClientes(totalRegistros) {
    const paginas = Math.max(
      1,
      Math.ceil(totalRegistros / registrosPorPaginaClientes),
    );

    paginaActualClientes = Math.max(1, Math.min(paginaActualClientes, paginas));

    const inicio = (paginaActualClientes - 1) * registrosPorPaginaClientes;
    const fin = Math.min(inicio + registrosPorPaginaClientes, totalRegistros);

    document.getElementById("infoPaginaClientes").textContent =
      totalRegistros === 0
        ? "No hay registros"
        : `Mostrando ${inicio + 1}–${fin} de ${totalRegistros} registros`;

    document.getElementById("paginaClientes").textContent =
      `Página ${paginaActualClientes} de ${paginas}`;

    document.getElementById("anteriorClientes").disabled =
      paginaActualClientes === 1;

    document.getElementById("siguienteClientes").disabled =
      paginaActualClientes === paginas;

    return { inicio, fin };
  }

  // =====================================
  // MOSTRAR CLIENTES EN LA TABLA
  // =====================================

  function mostrarClientes() {
    const busqueda = buscarCliente.value.trim().toLocaleLowerCase("es");

    const filtroEstado = document.getElementById("filtrarEstadoCliente").value;

    const ordenSeleccionado = document.getElementById("ordenarClientes").value;

    // Buscar, filtrar y ordenar en una sola lista
    const filtrados = clientes
      .filter((cliente) => {
        const texto = [
          cliente.nombre,
          cliente.apellido,
          cliente.cedula,
          cliente.correo,
        ]
          .join(" ")
          .toLocaleLowerCase("es");

        const coincideBusqueda = texto.includes(busqueda);

        const coincideEstado = !filtroEstado || cliente.estado === filtroEstado;

        return coincideBusqueda && coincideEstado;
      })
      .sort((a, b) =>
        ordenSeleccionado === "desc"
          ? Number(b.id_cliente) - Number(a.id_cliente)
          : Number(a.id_cliente) - Number(b.id_cliente),
      );

    const { inicio, fin } = actualizarPaginacionClientes(filtrados.length);

    tablaClientes.replaceChildren();

    if (filtrados.length === 0) {
      const fila = document.createElement("tr");
      const celda = document.createElement("td");

      celda.colSpan = 6;
      celda.className = "empty-table";
      celda.textContent =
        busqueda || filtroEstado
          ? "No se encontraron clientes con esos filtros."
          : "Todavía no hay clientes registrados.";

      fila.appendChild(celda);
      tablaClientes.appendChild(fila);
      return;
    }

    filtrados.slice(inicio, fin).forEach((cliente) => {
      const fila = document.createElement("tr");

      // Nombre y apellido
      const celdaNombre = document.createElement("td");
      const nombre = document.createElement("strong");
      const identificador = document.createElement("small");

      nombre.className = "cliente-nombre";
      nombre.textContent = `${cliente.nombre} ${cliente.apellido}`;

      identificador.className = "cliente-id";
      identificador.textContent = `ID: ${cliente.id_cliente}`;

      celdaNombre.append(nombre, identificador);

      // Otros datos
      function crearCelda(valor) {
        const celda = document.createElement("td");
        celda.textContent = valor ?? "—";
        return celda;
      }

      // Estado
      const celdaEstado = document.createElement("td");
      const estado = document.createElement("span");

      estado.className = `estado-badge ${
        cliente.estado === "activo" ? "activo" : "inactivo"
      }`;

      estado.textContent = cliente.estado;
      celdaEstado.appendChild(estado);

      // Acciones
      const celdaAcciones = document.createElement("td");
      const acciones = document.createElement("div");
      acciones.className = "acciones-cliente";

      const editar = document.createElement("button");
      editar.type = "button";
      editar.className = "btn-accion";
      editar.title = "Editar cliente";
      editar.setAttribute("aria-label", "Editar cliente");
      editar.innerHTML = '<i data-lucide="pencil"></i>';

      editar.addEventListener("click", () => {
        abrirModalEditar(cliente);
      });

      const cambiarEstado = document.createElement("button");
      cambiarEstado.type = "button";

      const estaActivo = cliente.estado === "activo";

      cambiarEstado.className = `btn-accion ${estaActivo ? "desactivar" : "activar"}`;

      cambiarEstado.title = estaActivo
        ? "Desactivar cliente"
        : "Activar cliente";

      cambiarEstado.setAttribute("aria-label", cambiarEstado.title);

      cambiarEstado.innerHTML = estaActivo
        ? '<i data-lucide="user-x"></i>'
        : '<i data-lucide="user-check"></i>';

      cambiarEstado.addEventListener("click", () => {
        modificarEstado(cliente);
      });

      const eliminar = document.createElement("button");

      eliminar.type = "button";
      eliminar.className = "btn-accion eliminar";
      eliminar.title = "Eliminar cliente";
      eliminar.setAttribute("aria-label", "Eliminar cliente");
      eliminar.innerHTML = '<i data-lucide="trash-2"></i>';

      // Solo mostrar al administrador
      if (rolUsuarioActual === "administrador") {
        eliminar.addEventListener("click", () => {
          confirmarEliminacion(cliente);
        });

        acciones.append(editar, cambiarEstado, eliminar);
      } else {
        acciones.append(editar, cambiarEstado);
      }

      celdaAcciones.appendChild(acciones);

      fila.append(
        celdaNombre,
        crearCelda(cliente.cedula),
        crearCelda(cliente.correo),
        crearCelda(cliente.telefono),
        celdaEstado,
        celdaAcciones,
      );

      tablaClientes.appendChild(fila);
    });

    actualizarIconos();
  }

  // =====================================
  // BUSCAR CLIENTES
  // =====================================

  function reiniciarPaginaClientes() {
    paginaActualClientes = 1;
    mostrarClientes();
  }

  buscarCliente.addEventListener("input", reiniciarPaginaClientes);

  document
    .getElementById("filtrarEstadoCliente")
    .addEventListener("change", reiniciarPaginaClientes);

  document
    .getElementById("ordenarClientes")
    .addEventListener("change", reiniciarPaginaClientes);

  // =====================================
  // ABRIR FORMULARIO NUEVO CLIENTE
  // =====================================

  botonNuevo.addEventListener("click", () => {
    clienteEditando = null;
    formulario.reset();

    tituloModal.textContent = "Registrar cliente";
    botonGuardar.querySelector("span").textContent = "Guardar cliente";

    mensajeFormulario.textContent = "";
    modal.hidden = false;

    document.getElementById("nombreCliente").focus();
  });

  // =====================================
  // ABRIR FORMULARIO EDITAR CLIENTE
  // =====================================

  function abrirModalEditar(cliente) {
    clienteEditando = cliente.id_cliente;

    document.getElementById("nombreCliente").value = cliente.nombre;

    document.getElementById("apellidoCliente").value = cliente.apellido;

    document.getElementById("cedulaCliente").value = cliente.cedula;

    document.getElementById("correoCliente").value = cliente.correo;

    document.getElementById("telefonoCliente").value = cliente.telefono;

    document.getElementById("direccionCliente").value = cliente.direccion;

    tituloModal.textContent = "Editar cliente";
    botonGuardar.querySelector("span").textContent = "Guardar cambios";

    mensajeFormulario.textContent = "";
    modal.hidden = false;

    document.getElementById("nombreCliente").focus();
  }

  // =====================================
  // CERRAR MODAL
  // =====================================

  function cerrarModal() {
    modal.hidden = true;
    clienteEditando = null;
    formulario.reset();
    mensajeFormulario.textContent = "";
  }

  botonCerrarModal.addEventListener("click", cerrarModal);
  botonCancelar.addEventListener("click", cerrarModal);

  // =====================================
  // GUARDAR CLIENTE
  // =====================================

  formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    const datos = {
      nombre: document.getElementById("nombreCliente").value.trim(),

      apellido: document.getElementById("apellidoCliente").value.trim(),

      cedula: document.getElementById("cedulaCliente").value.trim(),

      telefono: document.getElementById("telefonoCliente").value.trim(),

      correo: document
        .getElementById("correoCliente")
        .value.trim()
        .toLowerCase(),

      direccion: document.getElementById("direccionCliente").value.trim(),
    };

    const editando = clienteEditando !== null;

    const url = editando ? `/api/clientes/${clienteEditando}` : "/api/clientes";

    botonGuardar.disabled = true;

    try {
      const respuesta = await fetch(url, {
        method: editando ? "PUT" : "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(datos),
      });

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        mostrarMensaje(
          mensajeFormulario,
          resultado.mensaje || "No fue posible guardar.",
          false,
        );
        return;
      }

      cerrarModal();

      await cargarClientes();

      mostrarMensaje(mensajeClientes, resultado.mensaje, true);
    } catch (error) {
      console.error("Error al guardar cliente:", error);

      mostrarMensaje(
        mensajeFormulario,
        "No fue posible conectar con el servidor.",
        false,
      );
    } finally {
      botonGuardar.disabled = false;
    }
  });

  // =====================================
  // ACTIVAR / DESACTIVAR CLIENTE
  // =====================================

  async function modificarEstado(cliente) {
    const nuevoEstado = cliente.estado === "activo" ? "inactivo" : "activo";

    const confirmado = await abrirConfirmacionCliente(
      `¿Deseas cambiar el estado de ${cliente.nombre} ${cliente.apellido} a ${nuevoEstado}?`,
    );

    if (!confirmado) return;

    try {
      const respuesta = await fetch(
        `/api/clientes/${cliente.id_cliente}/estado`,
        {
          method: "PATCH",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            estado: nuevoEstado,
          }),
        },
      );

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        mostrarMensaje(
          mensajeClientes,
          resultado.mensaje || "No se pudo cambiar el estado.",
          false,
        );
        return;
      }

      await cargarClientes();

      mostrarMensaje(mensajeClientes, resultado.mensaje, true);
    } catch (error) {
      console.error("Error al cambiar estado:", error);

      mostrarMensaje(
        mensajeClientes,
        "No fue posible conectar con el servidor.",
        false,
      );
    }
  }

  async function confirmarEliminacion(cliente) {
    const confirmado = await abrirConfirmacionCliente(
      `¿Estás seguro de eliminar a ${cliente.nombre} ${cliente.apellido}? Esta acción no se puede deshacer.`,
    );

    if (!confirmado) return;

    try {
      const respuesta = await fetch(`/api/clientes/${cliente.id_cliente}`, {
        method: "DELETE",
        credentials: "same-origin",
      });

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        mostrarMensaje(
          mensajeClientes,
          resultado.mensaje || "No se pudo eliminar el cliente.",
          false,
        );
        return;
      }

      await cargarClientes();

      mostrarMensaje(mensajeClientes, resultado.mensaje, true);
    } catch (error) {
      console.error("Error al eliminar cliente:", error);

      mostrarMensaje(
        mensajeClientes,
        "No fue posible conectar con el servidor.",
        false,
      );
    }
  }

  // =====================================
  // CERRAR SESIÓN
  // =====================================

  botonCerrarSesion.addEventListener("click", async () => {
    botonCerrarSesion.disabled = true;

    try {
      const respuesta = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!respuesta.ok) {
        throw new Error("No se pudo cerrar la sesión.");
      }

      window.location.replace("../../index.html");
    } catch (error) {
      console.error("Error al cerrar sesión:", error);

      mostrarMensaje(mensajeClientes, "No se pudo cerrar la sesión.", false);

      botonCerrarSesion.disabled = false;
    }
  });

  // =====================================
  // MÓDULOS PENDIENTES
  // =====================================

  document.querySelectorAll(".modulo-pendiente").forEach((enlace) => {
    enlace.addEventListener("click", (event) => {
      event.preventDefault();
      alert("Este módulo estará disponible próximamente.");
    });
  });

  // =====================================
  // AJUSTAR ALTURA DEL IFRAME
  // =====================================

  function activarAlturaAutomatica(nombreModulo) {
    if (window.parent === window) return;

    let ultimaAltura = 0;

    const actualizarAltura = () => {
      if (document.hidden) return;

      const contenido = document.querySelector(".main-content");

      if (!contenido) return;

      const altura = Math.ceil(
        contenido.getBoundingClientRect().bottom -
          document.documentElement.getBoundingClientRect().top +
          16,
      );

      if (altura === ultimaAltura || altura < 100) return;

      ultimaAltura = altura;

      window.parent.postMessage(
        {
          tipo: "ALTURA_MODULO",
          modulo: nombreModulo,
          altura,
        },
        window.location.origin,
      );
    };

    const observador = new ResizeObserver(actualizarAltura);

    const contenido = document.querySelector(".main-content");

    if (contenido) {
      observador.observe(contenido);
    }

    requestAnimationFrame(actualizarAltura);
    window.addEventListener("load", actualizarAltura);
  }
  activarAlturaAutomatica("clientes");

  function ajustarModalesVisibles() {
    if (window.parent === window) return;

    const selectores = [".modal-overlay", ".turnos-overlay"];

    const modales = document.querySelectorAll(selectores.join(", "));

    function actualizar() {
      const marco = window.frameElement;
      if (!marco) return;

      const rect = marco.getBoundingClientRect();
      const altoPantalla = window.parent.innerHeight;

      const inicioVisible = Math.max(0, -rect.top);

      const altoVisible = Math.max(
        0,
        Math.min(
          altoPantalla - Math.max(0, rect.top),
          rect.height - inicioVisible,
        ),
      );

      modales.forEach((modal) => {
        if (modal.hidden) return;

        modal.style.top = `${inicioVisible}px`;
        modal.style.height = `${altoVisible}px`;

        const tarjeta = modal.querySelector(".modal-card, .turnos-modal");

        if (tarjeta) {
          tarjeta.style.maxHeight = `${Math.max(100, altoVisible - 32)}px`;
        }
      });
    }

    const observador = new MutationObserver(actualizar);

    modales.forEach((modal) => {
      observador.observe(modal, {
        attributes: true,
        attributeFilter: ["hidden"],
      });
    });

    window.parent.addEventListener("scroll", actualizar, {
      passive: true,
    });

    window.parent.addEventListener("resize", actualizar);
    window.addEventListener("resize", actualizar);

    actualizar();
  }
  ajustarModalesVisibles();

  // Permitir abrir "Nuevo cliente" desde Accesos rápidos.
  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin) return;
    if (event.source !== window.parent) return;

    if (event.data?.tipo === "ABRIR_NUEVO_CLIENTE") {
      botonNuevo.click();
    }
  });

  // Informar al dashboard que Clientes terminó de inicializarse.
  if (window.parent !== window) {
    window.parent.postMessage(
      { tipo: "CLIENTES_LISTO" },
      window.location.origin,
    );
  }
});
