document.addEventListener("DOMContentLoaded", async () => {
  const dashboard = document.getElementById("dashboard");
  const cargando = document.getElementById("cargando");
  const tabla = document.getElementById("tablaTurnos");
  const buscar = document.getElementById("buscarTurno");
  const mensaje = document.getElementById("mensajeTurnos");

  const modalNuevo = document.getElementById("modalNuevoTurno");
  const modalDetalles = document.getElementById("modalDetallesTurno");
  const formulario = document.getElementById("formularioTurno");
  const citaTurno = document.getElementById("citaTurno");
  const guardarTurno = document.getElementById("guardarTurno");
  const mensajeFormulario = document.getElementById("mensajeFormularioTurno");

  let turnos = [];
  let usuarioActual = null;

  function iconos() {
    if (window.lucide) window.lucide.createIcons();
  }

  function avisar(texto, exito = false, elemento = mensaje) {
    elemento.textContent = texto;
    elemento.classList.toggle("exito", exito);

    if (elemento !== mensaje || !texto) return;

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

  function fechaTexto(valor) {
    if (!valor) return "—";
    const fecha = String(valor).slice(0, 10);
    const [anio, mes, dia] = fecha.split("-");
    return `${dia}/${mes}/${anio}`;
  }

  function horaTexto(valor) {
    return valor ? String(valor).slice(0, 5) : "—";
  }

  function fechaHoraTexto(valor) {
    if (!valor) return "—";

    return new Intl.DateTimeFormat("es-EC", {
      timeZone: "America/Guayaquil",
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(valor));
  }

  function sesionVencida() {
    window.top.location.replace("/index.html");
  }

  async function peticion(url, opciones = {}) {
    const respuesta = await fetch(url, {
      credentials: "same-origin",
      cache: "no-store",
      ...opciones,
    });

    if (respuesta.status === 401) {
      sesionVencida();
      throw new Error("Tu sesión ha expirado.");
    }

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      const error = new Error(
        datos.mensaje || "No se pudo completar la operación.",
      );
      error.status = respuesta.status;
      throw error;
    }

    return datos;
  }

  function celda(valor) {
    const td = document.createElement("td");
    td.textContent = valor ?? "—";
    return td;
  }

  function botonAccion(icono, titulo, clase, funcion) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = `turnos-action ${clase}`;
    boton.title = titulo;
    boton.setAttribute("aria-label", titulo);

    const i = document.createElement("i");
    i.setAttribute("data-lucide", icono);
    boton.appendChild(i);

    boton.addEventListener("click", funcion);
    return boton;
  }

  let paginaActualTurnos = 1;
  const registrosPorPaginaTurnos = 10;

  document.getElementById("anteriorTurnos").addEventListener("click", () => {
    paginaActualTurnos--;
    mostrarTurnos();
  });

  document.getElementById("siguienteTurnos").addEventListener("click", () => {
    paginaActualTurnos++;
    mostrarTurnos();
  });

  function actualizarPaginacionTurnos(totalRegistros) {
    const paginas = Math.max(
      1,
      Math.ceil(totalRegistros / registrosPorPaginaTurnos),
    );

    paginaActualTurnos = Math.max(1, Math.min(paginaActualTurnos, paginas));

    const inicio = (paginaActualTurnos - 1) * registrosPorPaginaTurnos;
    const fin = Math.min(inicio + registrosPorPaginaTurnos, totalRegistros);

    document.getElementById("infoPaginaTurnos").textContent =
      totalRegistros === 0
        ? "No hay registros"
        : `Mostrando ${inicio + 1}–${fin} de ${totalRegistros} registros`;

    document.getElementById("paginaTurnos").textContent =
      `Página ${paginaActualTurnos} de ${paginas}`;

    document.getElementById("anteriorTurnos").disabled =
      paginaActualTurnos === 1;

    document.getElementById("siguienteTurnos").disabled =
      paginaActualTurnos === paginas;

    return { inicio, fin };
  }

  function mostrarTurnos() {
    const busqueda = buscar.value.trim().toLocaleLowerCase("es");

    const filtroEstado = document.getElementById("filtrarEstadoTurno").value;
    const ordenSeleccionado = document.getElementById("ordenarTurnos").value;

    const filtrados = turnos
      .filter((turno) => {
        const texto = [
          turno.numero_turno,
          `T-${String(turno.numero_turno).padStart(3, "0")}`,
          turno.nombre_cliente,
          turno.apellido_cliente,
          turno.nombre_responsable,
          fechaTexto(turno.fecha_turno),
        ]
          .join(" ")
          .toLocaleLowerCase("es");

        const coincideBusqueda = texto.includes(busqueda);

        const coincideEstado = !filtroEstado || turno.estado === filtroEstado;

        return coincideBusqueda && coincideEstado;
      })
      .sort((a, b) =>
        ordenSeleccionado === "asc"
          ? Number(a.id_turno) - Number(b.id_turno)
          : Number(b.id_turno) - Number(a.id_turno),
      );
    const { inicio, fin } = actualizarPaginacionTurnos(filtrados.length);

    tabla.replaceChildren();

    if (filtrados.length === 0) {
      const fila = document.createElement("tr");
      const td = celda(
        busqueda
          ? "No se encontraron turnos."
          : "Todavía no hay turnos registrados.",
      );
      td.colSpan = 7;
      td.className = "empty-table";
      fila.appendChild(td);
      tabla.appendChild(fila);
      return;
    }

    filtrados.slice(inicio, fin).forEach((turno) => {
      const fila = document.createElement("tr");

      const numero = celda(`T-${String(turno.numero_turno).padStart(3, "0")}`);

      const cliente = document.createElement("td");
      const nombre = document.createElement("strong");
      nombre.className = "turnos-cliente";
      nombre.textContent = `${turno.nombre_cliente} ${turno.apellido_cliente}`;

      const referencia = document.createElement("small");
      referencia.className = "turnos-id";
      referencia.textContent = `Cita #${turno.id_cita}`;

      cliente.append(nombre, referencia);

      const estado = document.createElement("td");
      const etiqueta = document.createElement("span");
      etiqueta.className = `turno-estado ${turno.estado}`;
      etiqueta.textContent = turno.estado.replaceAll("_", " ");
      estado.appendChild(etiqueta);

      const acciones = document.createElement("td");
      const botones = document.createElement("div");
      botones.className = "turnos-actions";

      botones.appendChild(
        botonAccion("eye", "Ver detalles", "", () => {
          mostrarDetalles(turno);
        }),
      );

      const puedeAtender =
        usuarioActual?.rol === "administrador" ||
        String(usuarioActual?.id_usuario) === String(turno.id_usuario);

      if (turno.estado === "esperando" && puedeAtender) {
        botones.appendChild(
          botonAccion("play", "Iniciar atención", "success", () => {
            ejecutarAccion(turno, "iniciar");
          }),
        );

        botones.appendChild(
          botonAccion("user-x", "Marcar no asistió", "warning", () => {
            ejecutarAccion(turno, "no-asistio");
          }),
        );
      }

      if (
        turno.estado === "esperando" &&
        usuarioActual?.rol === "administrador"
      ) {
        botones.appendChild(
          botonAccion("ban", "Cancelar turno", "danger", () => {
            ejecutarAccion(turno, "cancelar");
          }),
        );
      }

      if (turno.estado === "en_atencion" && puedeAtender) {
        botones.appendChild(
          botonAccion("check", "Finalizar atención", "success", () => {
            ejecutarAccion(turno, "finalizar");
          }),
        );
      }

      acciones.appendChild(botones);

      fila.append(
        numero,
        cliente,
        celda(turno.nombre_responsable),
        celda(fechaTexto(turno.fecha_turno)),
        celda(horaTexto(turno.hora_cita)),
        estado,
        acciones,
      );

      tabla.appendChild(fila);
    });

    iconos();
  }

  async function cargarTurnos() {
    const datos = await peticion("/api/turnos");
    turnos = Array.isArray(datos.turnos) ? datos.turnos : [];
    mostrarTurnos();
  }

  function reiniciarPaginaTurnos() {
    paginaActualTurnos = 1;
    mostrarTurnos();
  }

  buscar.addEventListener("input", reiniciarPaginaTurnos);

  document
    .getElementById("filtrarEstadoTurno")
    .addEventListener("change", reiniciarPaginaTurnos);

  document
    .getElementById("ordenarTurnos")
    .addEventListener("change", reiniciarPaginaTurnos);

  // =====================================
  // FORMULARIO DE GENERACIÓN
  // =====================================

  async function cargarCitasDisponibles() {
    const datos = await peticion("/api/turnos/citas-disponibles");

    citaTurno.replaceChildren();
    citaTurno.appendChild(new Option("Selecciona una cita", ""));

    const disponibles = Array.isArray(datos.citas) ? datos.citas : [];

    disponibles.forEach((cita) => {
      const texto =
        `Cita #${cita.id_cita} - ` +
        `${cita.nombre_cliente} ${cita.apellido_cliente} - ` +
        `${fechaTexto(cita.fecha)} ${horaTexto(cita.hora)}`;

      citaTurno.appendChild(new Option(texto, String(cita.id_cita)));
    });

    return disponibles.length;
  }

  document.getElementById("nuevoTurno").addEventListener("click", async () => {
    try {
      formulario.reset();
      avisar("", false, mensajeFormulario);

      const cantidad = await cargarCitasDisponibles();

      modalNuevo.hidden = false;

      if (!cantidad) {
        avisar(
          "No existen citas disponibles para generar turnos.",
          false,
          mensajeFormulario,
        );
      }

      citaTurno.focus();
    } catch (error) {
      avisar(error.message);
    }
  });

  function cerrarNuevo() {
    modalNuevo.hidden = true;
    formulario.reset();
    avisar("", false, mensajeFormulario);
  }

  document
    .getElementById("cerrarNuevoTurno")
    .addEventListener("click", cerrarNuevo);

  document
    .getElementById("cancelarNuevoTurno")
    .addEventListener("click", cerrarNuevo);

  formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!citaTurno.value) {
      avisar("Selecciona una cita.", false, mensajeFormulario);
      return;
    }

    guardarTurno.disabled = true;

    try {
      const datos = await peticion("/api/turnos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id_cita: Number(citaTurno.value),
        }),
      });

      cerrarNuevo();
      await cargarTurnos();
      avisar(datos.mensaje, true);
    } catch (error) {
      avisar(error.message, false, mensajeFormulario);
    } finally {
      guardarTurno.disabled = false;
    }
  });

  // =====================================
  // DETALLES
  // =====================================

  function mostrarDetalles(turno) {
    document.getElementById("detalleNumero").textContent =
      `T-${String(turno.numero_turno).padStart(3, "0")}`;

    document.getElementById("detalleEstado").textContent =
      turno.estado.replaceAll("_", " ");

    document.getElementById("detalleCita").textContent = `#${turno.id_cita}`;

    document.getElementById("detalleCliente").textContent =
      `${turno.nombre_cliente} ${turno.apellido_cliente}`;

    document.getElementById("detalleResponsable").textContent =
      turno.nombre_responsable;

    document.getElementById("detalleFecha").textContent = fechaTexto(
      turno.fecha_turno,
    );

    document.getElementById("detalleHora").textContent = horaTexto(
      turno.hora_cita,
    );

    document.getElementById("detalleEstadoCita").textContent =
      turno.estado_cita.replaceAll("_", " ");

    document.getElementById("detalleInicio").textContent = fechaHoraTexto(
      turno.hora_inicio,
    );

    document.getElementById("detalleFin").textContent = fechaHoraTexto(
      turno.hora_fin,
    );

    modalDetalles.hidden = false;
    document.getElementById("cerrarDetallesX").focus();
  }

  function cerrarDetalles() {
    modalDetalles.hidden = true;
  }

  document
    .getElementById("cerrarDetallesX")
    .addEventListener("click", cerrarDetalles);

  document
    .getElementById("cerrarDetallesTurno")
    .addEventListener("click", cerrarDetalles);

  // =====================================
  // CAMBIO DE ESTADO
  // =====================================

  // =====================================
  // MODAL DE CONFIRMACIÓN
  // =====================================

  function confirmarAccion(texto, titulo = "Confirmar acción") {
    return new Promise((resolve) => {
      const modal = document.getElementById("modalConfirmacionTurno");
      const aceptar = document.getElementById("aceptarConfirmacionTurno");
      const volver = document.getElementById("volverConfirmacionTurno");

      document.getElementById("tituloConfirmacionTurno").textContent = titulo;
      document.getElementById("textoConfirmacionTurno").textContent = texto;

      modal.hidden = false;
      iconos();
      aceptar.focus();

      function cerrar(resultado) {
        modal.hidden = true;
        aceptar.removeEventListener("click", aceptarAccion);
        volver.removeEventListener("click", cancelarAccion);
        document.removeEventListener("keydown", manejarEscape);
        resolve(resultado);
      }

      function aceptarAccion() {
        cerrar(true);
      }

      function cancelarAccion() {
        cerrar(false);
      }

      function manejarEscape(event) {
        if (event.key === "Escape") cerrar(false);
      }

      aceptar.addEventListener("click", aceptarAccion);
      volver.addEventListener("click", cancelarAccion);
      document.addEventListener("keydown", manejarEscape);
    });
  }

  // =====================================
  // EJECUTAR ACCIÓN DEL TURNO
  // =====================================

  async function ejecutarAccion(turno, accion) {
    const mensajes = {
      iniciar: {
        titulo: "Iniciar atención",
        texto: "¿Deseas comenzar la atención de este turno?",
      },
      finalizar: {
        titulo: "Finalizar atención",
        texto:
          "¿Confirmas que la atención ha terminado? La cita pasará a completada.",
      },
      cancelar: {
        titulo: "Cancelar turno",
        texto: "¿Deseas cancelar este turno? La cita también será cancelada.",
      },
      "no-asistio": {
        titulo: "Registrar inasistencia",
        texto: "¿Confirmas que el cliente no asistió a la cita?",
      },
    };

    const confirmado = await confirmarAccion(
      mensajes[accion].texto,
      mensajes[accion].titulo,
    );

    if (!confirmado) return;

    try {
      const datos = await peticion(`/api/turnos/${turno.id_turno}/${accion}`, {
        method: "PATCH",
      });

      await cargarTurnos();
      avisar(datos.mensaje, true);
    } catch (error) {
      avisar(error.message);
    }
  }

  // =====================================
  // ACTUALIZACIÓN SILENCIOSA DESDE DASHBOARD
  // =====================================

  window.addEventListener("message", async (event) => {
    if (event.origin !== window.location.origin) return;
    if (event.source !== window.parent) return;
    if (event.data?.tipo !== "ACTUALIZAR_TURNOS") return;
    animarEntrada();
    try {
      await cargarTurnos();
    } catch (error) {
      console.error("Error al actualizar turnos:", error);
    }
  });

  function animarEntrada() {
    const contenido = document.querySelector(".turnos-main");
    if (!contenido) return;

    contenido.style.animation = "none";
    void contenido.offsetWidth;
    contenido.style.animation = "entradaSuave 0.45s ease-out both";
  }

  // =====================================
  // CARGA INICIAL
  // =====================================

  try {
    const sesion = await peticion("/api/auth/mi-sesion");

    usuarioActual = sesion.usuario;

    if (
      !usuarioActual ||
      !["administrador", "empleado"].includes(usuarioActual.rol)
    ) {
      sesionVencida();
      return;
    }

    await cargarTurnos();

    cargando.hidden = true;
    dashboard.hidden = false;
    iconos();
  } catch (error) {
    console.error("Error al cargar Turnos:", error);
    cargando.hidden = true;

    if (usuarioActual) {
      dashboard.hidden = false;
      avisar(error.message);
    }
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
  activarAlturaAutomatica("turnos");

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
