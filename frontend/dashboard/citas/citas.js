document.addEventListener("DOMContentLoaded", async () => {
  // =====================================
  // ELEMENTOS DEL MÓDULO
  // =====================================

  const dashboard = document.getElementById("dashboard");
  const cargando = document.getElementById("cargando");

  const tablaCitas = document.getElementById("tablaCitas");
  const buscarCita = document.getElementById("buscarCita");
  const mensajeCitas = document.getElementById("mensajeCitas");

  const modal = document.getElementById("modalCita");
  const formulario = document.getElementById("formularioCita");
  const mensajeFormulario = document.getElementById("mensajeFormularioCita");

  const botonNuevaCita = document.getElementById("nuevaCita");
  const botonCerrarModal = document.getElementById("cerrarModalCita");
  const botonCancelar = document.getElementById("cancelarCita");
  const botonGuardar = document.getElementById("guardarCita");

  const clienteCita = document.getElementById("clienteCita");
  const usuarioCita = document.getElementById("usuarioCita");
  const fechaCita = document.getElementById("fechaCita");
  const horaCita = document.getElementById("horaCita");
  const motivoCita = document.getElementById("motivoCita");
  const observacionesCita = document.getElementById("observacionesCita");

  let citas = [];
  let usuarioActual = null;
  let citaEditando = null;

  // =====================================
  // FUNCIONES AUXILIARES
  // =====================================

  function actualizarIconos() {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  function mostrarMensaje(elemento, texto, exito = false) {
    elemento.textContent = texto;
    elemento.classList.remove("mensaje-exito", "mensaje-error");

    elemento.classList.add(exito ? "mensaje-exito" : "mensaje-error");

    // Los mensajes del formulario permanecen dentro del modal.
    if (elemento !== mensajeCitas || !texto) return;

    // Los mensajes generales aparecen como notificaciones flotantes.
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

  function limpiarMensaje(elemento) {
    elemento.textContent = "";
    elemento.classList.remove("mensaje-exito", "mensaje-error");
  }

  function fechaEcuador() {
    const partes = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Guayaquil",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());

    const obtener = (tipo) => partes.find((parte) => parte.type === tipo).value;

    return obtener("year") + "-" + obtener("month") + "-" + obtener("day");
  }

  function formatearFecha(fecha) {
    if (!fecha) return "—";

    // Soporta fechas YYYY-MM-DD y fechas ISO.
    const valor = String(fecha).slice(0, 10);
    const partes = valor.split("-");

    if (partes.length !== 3) return valor;

    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }

  function formatearHora(hora) {
    if (!hora) return "—";

    return String(hora).slice(0, 5);
  }

  function manejarSesionVencida() {
    // Si el servidor confirma que la sesión expiró,
    // volver al Login, incluso desde la vista integrada.
    window.top.location.replace("/index.html");
  }

  // =====================================
  // COMPROBAR CITAS ATRASADAS
  // =====================================

  function fechaHoraActualEcuador() {
    const partes = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Guayaquil",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date());

    const valor = (tipo) => partes.find((parte) => parte.type === tipo)?.value;

    return (
      `${valor("year")}-${valor("month")}-${valor("day")}` +
      `T${valor("hour")}:${valor("minute")}`
    );
  }

  function citaEstaAtrasada(cita) {
    if (cita.estado !== "pendiente") {
      return false;
    }

    const fecha = String(cita.fecha).slice(0, 10);
    const hora = String(cita.hora).slice(0, 5);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
    if (!/^\d{2}:\d{2}$/.test(hora)) return false;

    return `${fecha}T${hora}` < fechaHoraActualEcuador();
  }

  let paginaActualCitas = 1;
  const registrosPorPaginaCitas = 10;

  document.getElementById("anteriorCitas").addEventListener("click", () => {
    paginaActualCitas--;
    mostrarCitas();
  });

  document.getElementById("siguienteCitas").addEventListener("click", () => {
    paginaActualCitas++;
    mostrarCitas();
  });

  function actualizarPaginacionCitas(totalRegistros) {
    const paginas = Math.max(
      1,
      Math.ceil(totalRegistros / registrosPorPaginaCitas),
    );

    paginaActualCitas = Math.max(1, Math.min(paginaActualCitas, paginas));

    const inicio = (paginaActualCitas - 1) * registrosPorPaginaCitas;
    const fin = Math.min(inicio + registrosPorPaginaCitas, totalRegistros);

    document.getElementById("infoPaginaCitas").textContent =
      totalRegistros === 0
        ? "No hay registros"
        : `Mostrando ${inicio + 1}–${fin} de ${totalRegistros} registros`;

    document.getElementById("paginaCitas").textContent =
      `Página ${paginaActualCitas} de ${paginas}`;

    document.getElementById("anteriorCitas").disabled = paginaActualCitas === 1;

    document.getElementById("siguienteCitas").disabled =
      paginaActualCitas === paginas;

    return { inicio, fin };
  }

  // =====================================
  // MOSTRAR CITAS
  // =====================================

  function mostrarCitas() {
    const busqueda = buscarCita.value.trim().toLocaleLowerCase("es");

    const filtroEstado = document.getElementById("filtrarEstadoCita").value;
    const ordenSeleccionado = document.getElementById("ordenarCitas").value;

    const filtradas = citas
      .filter((cita) => {
        const texto = [
          cita.nombre_cliente,
          cita.apellido_cliente,
          cita.nombre_usuario,
          cita.motivo,
          formatearFecha(cita.fecha),
        ]
          .join(" ")
          .toLocaleLowerCase("es");

        const coincideBusqueda = texto.includes(busqueda);

        const coincideEstado =
          !filtroEstado ||
          (filtroEstado === "atrasada"
            ? citaEstaAtrasada(cita)
            : cita.estado === filtroEstado);

        return coincideBusqueda && coincideEstado;
      })
      .sort((a, b) =>
        ordenSeleccionado === "asc"
          ? Number(a.id_cita) - Number(b.id_cita)
          : Number(b.id_cita) - Number(a.id_cita),
      );

    const { inicio, fin } = actualizarPaginacionCitas(filtradas.length);

    tablaCitas.replaceChildren();

    if (filtradas.length === 0) {
      const fila = document.createElement("tr");
      const celda = document.createElement("td");

      celda.colSpan = 7;
      celda.className = "empty-table";
      celda.textContent = busqueda
        ? "No se encontraron citas con esa búsqueda."
        : "Todavía no hay citas registradas.";

      fila.appendChild(celda);
      tablaCitas.appendChild(fila);
      return;
    }

    filtradas.slice(inicio, fin).forEach((cita) => {
      const fila = document.createElement("tr");

      // Cliente
      const celdaCliente = document.createElement("td");

      const nombreCliente = document.createElement("strong");
      nombreCliente.className = "cita-cliente";
      nombreCliente.textContent = `${cita.nombre_cliente} ${cita.apellido_cliente}`;

      const identificador = document.createElement("small");
      identificador.className = "cita-id";
      identificador.textContent = `Cita #${cita.id_cita}`;

      celdaCliente.append(nombreCliente, identificador);

      // Otras columnas
      function crearCelda(valor) {
        const celda = document.createElement("td");
        celda.textContent = valor ?? "—";
        return celda;
      }

      // Estado de la cita
      const celdaEstado = document.createElement("td");
      const estado = document.createElement("span");

      const estadoActual = String(cita.estado ?? "pendiente").toLowerCase();
      const atrasada = citaEstaAtrasada(cita);

      estado.className = atrasada
        ? "estado-cita atrasada"
        : `estado-cita ${estadoActual.replaceAll("_", "-")}`;

      estado.textContent = atrasada
        ? "Atrasada"
        : estadoActual.replaceAll("_", " ");

      celdaEstado.appendChild(estado);

      const celdaAcciones = document.createElement("td");

      const botonDetalles = document.createElement("button");
      botonDetalles.type = "button";
      botonDetalles.className = "btn-detalles-cita";
      botonDetalles.title = "Ver detalles de la cita";
      botonDetalles.setAttribute("aria-label", "Ver detalles de la cita");

      botonDetalles.innerHTML = '<i data-lucide="eye"></i>';

      botonDetalles.addEventListener("click", () => {
        verDetallesCita(cita);
      });

      const botonEditar = document.createElement("button");
      botonEditar.type = "button";
      botonEditar.className = "btn-accion-cita editar";
      botonEditar.title = "Editar cita";
      botonEditar.setAttribute("aria-label", "Editar cita");
      botonEditar.innerHTML = '<i data-lucide="pencil"></i>';

      botonEditar.addEventListener("click", () => {
        abrirEditarCita(cita).catch((error) => {
          console.error("Error al editar la cita:", error);
          alert("No fue posible abrir la edición de la cita.");
        });
      });

      const botonCancelarCita = document.createElement("button");
      botonCancelarCita.type = "button";
      botonCancelarCita.className = "btn-accion-cita cancelar";
      botonCancelarCita.title = "Cancelar cita";
      botonCancelarCita.setAttribute("aria-label", "Cancelar cita");
      botonCancelarCita.innerHTML = '<i data-lucide="ban"></i>';

      botonCancelarCita.addEventListener("click", () => {
        confirmarCancelacionCita(cita).catch((error) => {
          console.error("Error al cancelar la cita:", error);
          alert("No fue posible completar la cancelación de la cita.");
        });
      });

      celdaAcciones.appendChild(botonDetalles);

      if (
        usuarioActual?.rol === "administrador" &&
        cita.estado === "pendiente"
      ) {
        celdaAcciones.append(botonEditar, botonCancelarCita);
      }

      fila.append(
        celdaCliente,
        crearCelda(cita.nombre_usuario),
        crearCelda(formatearFecha(cita.fecha)),
        crearCelda(formatearHora(cita.hora)),
        crearCelda(cita.motivo),
        celdaEstado,
        celdaAcciones,
      );

      tablaCitas.appendChild(fila);
      actualizarIconos();
    });
  }

  function reiniciarPaginaCitas() {
    paginaActualCitas = 1;
    mostrarCitas();
  }

  buscarCita.addEventListener("input", reiniciarPaginaCitas);

  document
    .getElementById("filtrarEstadoCita")
    .addEventListener("change", reiniciarPaginaCitas);

  document
    .getElementById("ordenarCitas")
    .addEventListener("change", reiniciarPaginaCitas);

  function verDetallesCita(cita) {
    const modalDetalles = document.getElementById("modalDetallesCita");

    const estadoActual = String(cita.estado || "pendiente").toLowerCase();

    document.getElementById("detalleId").textContent = `#${cita.id_cita}`;

    document.getElementById("detalleCliente").textContent =
      `${cita.nombre_cliente} ${cita.apellido_cliente}`;

    document.getElementById("detalleResponsable").textContent =
      cita.nombre_usuario || "—";

    document.getElementById("detalleFecha").textContent = formatearFecha(
      cita.fecha,
    );

    document.getElementById("detalleHora").textContent = formatearHora(
      cita.hora,
    );

    document.getElementById("detalleMotivo").textContent = cita.motivo || "—";

    document.getElementById("detalleObservaciones").textContent =
      cita.observaciones || "Sin observaciones";

    const estado = document.getElementById("detalleEstado");
    const atrasada = citaEstaAtrasada(cita);

    estado.className = atrasada
      ? "estado-cita atrasada"
      : `estado-cita ${estadoActual.replaceAll("_", "-")}`;

    estado.textContent = atrasada
      ? "Atrasada"
      : estadoActual.replaceAll("_", " ");

    modalDetalles.hidden = false;

    document.getElementById("cerrarDetallesX").focus();
  }

  // =====================================
  // CERRAR MODAL DETALLES DE CITA
  // =====================================

  const modalDetallesCita = document.getElementById("modalDetallesCita");

  const botonCerrarDetallesX = document.getElementById("cerrarDetallesX");

  const botonCerrarDetalles = document.getElementById("cerrarDetalles");

  function cerrarModalDetalles() {
    modalDetallesCita.hidden = true;
  }

  botonCerrarDetallesX.addEventListener("click", cerrarModalDetalles);

  botonCerrarDetalles.addEventListener("click", cerrarModalDetalles);

  // =====================================
  // CONSULTAR CITAS
  // =====================================

  async function cargarCitas() {
    const respuesta = await fetch("/api/citas", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });

    if (respuesta.status === 401) {
      manejarSesionVencida();
      throw new Error("La sesión ha expirado.");
    }

    if (!respuesta.ok) {
      throw new Error("No fue posible consultar las citas.");
    }

    const datos = await respuesta.json();

    citas = Array.isArray(datos.citas) ? datos.citas : [];

    mostrarCitas();
  }

  // =====================================
  // CARGAR CLIENTES ACTIVOS
  // =====================================

  async function cargarClientesActivos() {
    const respuesta = await fetch("/api/clientes", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });

    if (respuesta.status === 401) {
      manejarSesionVencida();
      throw new Error("La sesión ha expirado.");
    }

    if (!respuesta.ok) {
      throw new Error("No fue posible consultar los clientes.");
    }

    const datos = await respuesta.json();

    const clientes = Array.isArray(datos.clientes) ? datos.clientes : [];

    clienteCita.replaceChildren();

    const opcionInicial = new Option("Selecciona un cliente", "");

    clienteCita.appendChild(opcionInicial);

    clientes
      .filter((cliente) => cliente.estado === "activo")
      .sort((a, b) =>
        `${a.nombre} ${a.apellido}`.localeCompare(
          `${b.nombre} ${b.apellido}`,
          "es",
        ),
      )
      .forEach((cliente) => {
        const opcion = new Option(
          `${cliente.nombre} ${cliente.apellido} - ${cliente.cedula}`,
          String(cliente.id_cliente),
        );

        clienteCita.appendChild(opcion);
      });

    if (clienteCita.options.length === 1) {
      clienteCita.options[0].textContent =
        "No hay clientes activos disponibles";
    }
  }

  // =====================================
  // RESPONSABLE DE LA CITA
  // =====================================

  async function cargarEmpleadosActivos() {
    const respuesta = await fetch("/api/empleados", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });

    if (respuesta.status === 401) {
      manejarSesionVencida();
      throw new Error("La sesión ha expirado.");
    }

    if (!respuesta.ok) {
      throw new Error("No fue posible consultar los empleados.");
    }

    const datos = await respuesta.json();

    const empleados = Array.isArray(datos.empleados) ? datos.empleados : [];

    usuarioCita.replaceChildren();

    usuarioCita.appendChild(
      new Option("Selecciona un empleado responsable", ""),
    );

    empleados.forEach((empleado) => {
      usuarioCita.appendChild(
        new Option(empleado.nombre, String(empleado.id_usuario)),
      );
    });

    // Si quien inició sesión es empleado,
    // únicamente puede seleccionarse a sí mismo.
    if (usuarioActual.rol === "empleado") {
      usuarioCita.value = String(usuarioActual.id_usuario);
      usuarioCita.disabled = true;
    } else {
      usuarioCita.disabled = false;
    }

    if (usuarioCita.options.length === 1) {
      mostrarMensaje(
        mensajeFormulario,
        "No hay empleados activos disponibles.",
        false,
      );
    }
  }

  // =====================================
  // ABRIR FORMULARIO
  // =====================================

  botonNuevaCita.addEventListener("click", async () => {
    botonNuevaCita.disabled = true;

    try {
      citaEditando = null;
      clienteCita.disabled = false;

      document.getElementById("tituloModalCita").textContent = "Registrar cita";
      botonGuardar.querySelector("span").textContent = "Guardar cita";

      formulario.reset();
      limpiarMensaje(mensajeFormulario);

      await cargarClientesActivos();
      await cargarEmpleadosActivos();

      // Impedir seleccionar días anteriores
      fechaCita.min = fechaEcuador();

      modal.hidden = false;

      if (clienteCita.options.length === 1) {
        mostrarMensaje(
          mensajeFormulario,
          "Primero debes registrar un cliente activo.",
          false,
        );
      }

      clienteCita.focus();
      actualizarIconos();
    } catch (error) {
      console.error("Error al preparar formulario:", error);

      mostrarMensaje(
        mensajeCitas,
        "No fue posible cargar los datos del formulario.",
        false,
      );
    } finally {
      botonNuevaCita.disabled = false;
    }
  });

  // =====================================
  // CERRAR FORMULARIO
  // =====================================

  function cerrarModal() {
    modal.hidden = true;
    citaEditando = null;
    formulario.reset();
    limpiarMensaje(mensajeFormulario);
  }

  async function abrirEditarCita(cita) {
    try {
      formulario.reset();
      limpiarMensaje(mensajeFormulario);

      await cargarClientesActivos();
      await cargarEmpleadosActivos();

      citaEditando = cita.id_cita;

      document.getElementById("tituloModalCita").textContent =
        `Editar cita #${cita.id_cita}`;

      botonGuardar.querySelector("span").textContent = "Guardar cambios";

      clienteCita.value = String(cita.id_cliente);
      usuarioCita.value = String(cita.id_usuario);

      // Mantener la asignación original de la cita
      clienteCita.disabled = true;
      usuarioCita.disabled = true;

      fechaCita.min = fechaEcuador();
      fechaCita.value = String(cita.fecha).slice(0, 10);
      horaCita.value = String(cita.hora).slice(0, 5);

      motivoCita.value = cita.motivo || "";
      observacionesCita.value = cita.observaciones || "";

      modal.hidden = false;
      clienteCita.focus();

      actualizarIconos();
    } catch (error) {
      console.error("Error al preparar edición:", error);

      mostrarMensaje(
        mensajeCitas,
        "No fue posible abrir el formulario de edición.",
        false,
      );
    }
  }

  botonCerrarModal.addEventListener("click", cerrarModal);
  botonCancelar.addEventListener("click", cerrarModal);

  // No cerramos el formulario al hacer clic fuera.
  // Solo mediante Cancelar o la X.

  // =====================================
  // REGISTRAR CITA
  // =====================================

  formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    limpiarMensaje(mensajeFormulario);

    const datosCita = {
      id_cliente: Number(clienteCita.value),
      id_usuario: Number(usuarioCita.value),
      fecha: fechaCita.value,
      hora: horaCita.value,
      motivo: motivoCita.value.trim(),
      observaciones: observacionesCita.value.trim(),
    };

    if (!datosCita.id_cliente || !datosCita.id_usuario) {
      mostrarMensaje(
        mensajeFormulario,
        "Selecciona un cliente y un responsable.",
        false,
      );
      return;
    }

    if (datosCita.fecha < fechaEcuador()) {
      mostrarMensaje(
        mensajeFormulario,
        "No puedes registrar citas en fechas anteriores.",
        false,
      );
      return;
    }

    botonGuardar.disabled = true;

    try {
      const editando = citaEditando !== null;

      const url = editando ? `/api/citas/${citaEditando}` : "/api/citas";

      const respuesta = await fetch(url, {
        method: editando ? "PUT" : "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(datosCita),
      });

      if (respuesta.status === 401) {
        manejarSesionVencida();
        return;
      }

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        mostrarMensaje(
          mensajeFormulario,
          resultado.mensaje || "No fue posible registrar la cita.",
          false,
        );
        return;
      }

      cerrarModal();

      await cargarCitas();

      mostrarMensaje(
        mensajeCitas,
        resultado.mensaje || "Cita registrada correctamente.",
        true,
      );
    } catch (error) {
      console.error("Error al registrar cita:", error);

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
  // CANCELAR UNA CITA
  // =====================================

  async function confirmarCancelacionCita(cita) {
    const confirmado = window.confirm(
      `¿Deseas cancelar la cita #${cita.id_cita}?\n\n` +
      "La cita permanecerá registrada con estado cancelada.",
    );

    if (!confirmado) return;

    try {
      const respuesta = await fetch(`/api/citas/${cita.id_cita}/cancelar`, {
        method: "PATCH",
        credentials: "same-origin",
      });

      if (respuesta.status === 401) {
        manejarSesionVencida();
        return;
      }

      const resultado = await respuesta.json();

      if (!respuesta.ok) {
        mostrarMensaje(
          mensajeCitas,
          resultado.mensaje || "No fue posible cancelar la cita.",
          false,
        );
        return;
      }

      await cargarCitas();

      mostrarMensaje(
        mensajeCitas,
        resultado.mensaje || "Cita cancelada correctamente.",
        true,
      );
    } catch (error) {
      console.error("Error al cancelar cita:", error);

      mostrarMensaje(
        mensajeCitas,
        "No fue posible conectar con el servidor.",
        false,
      );
    }
  }

  // =====================================
  // ACTUALIZACIÓN SILENCIOSA DESDE DASHBOARD
  // =====================================

  window.addEventListener("message", async (event) => {
    if (event.origin !== window.location.origin) return;
    if (event.source !== window.parent) return;
    if (event.data?.tipo !== "ACTUALIZAR_CITAS") return;
    animarEntrada();
    try {
      await cargarCitas();
    } catch (error) {
      console.error("Error al actualizar citas:", error);
    }
  });

  function animarEntrada() {
    const contenido = document.querySelector("#dashboard .main-content");
    if (!contenido) return;

    contenido.style.animation = "none";
    void contenido.offsetWidth;
    contenido.style.animation = "entradaSuave 0.45s ease-out both";
  }

  // =====================================
  // COMPROBAR SESIÓN INICIAL
  // =====================================

  try {
    const respuesta = await fetch("/api/auth/mi-sesion", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });

    if (!respuesta.ok) {
      if (respuesta.status === 401) {
        manejarSesionVencida();
        return;
      }

      throw new Error("No fue posible verificar la sesión.");
    }

    const datos = await respuesta.json();

    usuarioActual = datos.usuario;

    if (
      !usuarioActual ||
      !["administrador", "empleado"].includes(usuarioActual.rol) ||
      !Number.isSafeInteger(Number(usuarioActual.id_usuario))
    ) {
      manejarSesionVencida();
      return;
    }

    // Consultar citas reales de PostgreSQL
    await cargarCitas();

    // Mostrar el módulo después de cargar los datos
    cargando.hidden = true;
    dashboard.hidden = false;

    actualizarIconos();
  } catch (error) {
    console.error("Error al iniciar módulo Citas:", error);

    cargando.hidden = true;

    mostrarMensaje(
      mensajeCitas,
      "No fue posible cargar el módulo de Citas.",
      false,
    );

    // No mostramos el módulo protegido si falla
    // la verificación de sesión.
  }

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
  activarAlturaAutomatica("citas");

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
});
