document.addEventListener("DOMContentLoaded", async () => {
  // =====================================
  // ACTIVAR ICONOS LUCIDE
  // =====================================

  if (window.lucide) {
    lucide.createIcons();
  }

  // =====================================
  // ELEMENTOS DEL DASHBOARD
  // =====================================

  const dashboard = document.getElementById("dashboard");
  const cargando = document.getElementById("cargando");

  const nombreSidebar = document.getElementById("nombreSidebar");
  const rolSidebar = document.getElementById("rolSidebar");
  const rolHeader = document.getElementById("rolHeader");

  const nombreBienvenida = document.getElementById("nombreBienvenida");
  const mensajeBienvenida = document.getElementById("mensajeBienvenida");

  const botonCerrar = document.getElementById("cerrarSesion");

  // =====================================
  // VERIFICAR SESIÓN
  // =====================================

  try {
    const respuesta = await fetch("/api/auth/mi-sesion", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });

    if (!respuesta.ok) {
      window.location.replace("../index.html");
      return;
    }

    const datos = await respuesta.json();
    const usuario = datos.usuario;

    if (!usuario || !usuario.rol) {
      window.location.replace("../index.html");
      return;
    }

    // =====================================
    // MOSTRAR DATOS DEL USUARIO
    // =====================================

    nombreSidebar.textContent = usuario.nombre;
    rolSidebar.textContent = usuario.rol;
    rolHeader.textContent = usuario.rol;

    // Mostrar primer nombre en la bienvenida
    const primerNombre = usuario.nombre.split(" ")[0];
    nombreBienvenida.textContent = primerNombre;

    // =====================================
    // CONTROL VISUAL POR ROLES
    // =====================================

    const opcionesAdmin = document.querySelectorAll(".solo-admin");

    if (usuario.rol === "administrador") {
      opcionesAdmin.forEach((opcion) => {
        opcion.hidden = false;
      });

      mensajeBienvenida.textContent =
        "Administra los usuarios, clientes, citas y turnos desde tu panel de control.";
    } else if (usuario.rol === "empleado") {
      opcionesAdmin.forEach((opcion) => {
        opcion.hidden = true;
      });

      mensajeBienvenida.textContent =
        "Gestiona clientes, citas y turnos desde tu espacio de trabajo.";
    } else {
      window.location.replace("../index.html");
      return;
    }

    // =====================================
    // MOSTRAR DASHBOARD
    // =====================================

    cargando.hidden = true;
    dashboard.hidden = false;
  } catch (error) {
    console.error("Error al consultar sesión:", error);

    cargando.hidden = false;
    dashboard.hidden = true;

    alert(
      "No fue posible comprobar la sesión. " +
        "Revisa la conexión con el servidor.",
    );

    return;
  }

  // =====================================
  // CERRAR SESIÓN
  // =====================================

  botonCerrar.addEventListener("click", async () => {
    botonCerrar.disabled = true;

    try {
      const respuesta = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!respuesta.ok) {
        throw new Error("No se pudo cerrar la sesión");
      }

      window.location.replace("../index.html");
    } catch (error) {
      console.error("Error al cerrar sesión:", error);

      alert("No se pudo cerrar la sesión. Inténtalo nuevamente.");
      botonCerrar.disabled = false;
    }
  });

  // =====================================
  // NAVEGACIÓN FLUIDA ENTRE MÓDULOS
  // =====================================

  const opcionesMenu = document.querySelectorAll(".menu-item");

  const vistaInicio = document.getElementById("vistaInicio");
  const vistaClientes = document.getElementById("vistaClientes");
  const marcoClientes = document.getElementById("marcoClientes");
  const vistaCitas = document.getElementById("vistaCitas");
  const marcoCitas = document.getElementById("marcoCitas");
  const vistaTurnos = document.getElementById("vistaTurnos");
  const marcoTurnos = document.getElementById("marcoTurnos");
  const vistaUsuarios = document.getElementById("vistaUsuarios");
  const marcoUsuarios = document.getElementById("marcoUsuarios");
  const vistaPerfil = document.getElementById("vistaPerfil");
  const marcoPerfil = document.getElementById("marcoPerfil");
  const abrirMiPerfil = document.getElementById("abrirMiPerfil");
  const vistaReportes = document.getElementById("vistaReportes");
  const marcoReportes = document.getElementById("marcoReportes");

  const encabezado = document.querySelector(".topbar");

  function activarMenu(destino) {
    opcionesMenu.forEach((opcion) => {
      opcion.classList.toggle(
        "active",
        opcion.getAttribute("href") === destino,
      );
    });
  }

  let actividadesInicio = [];
  let paginaActividad = 1;
  const actividadesPorPagina = 5;

  function mostrarActividadInicio() {
    const contenedor = document.getElementById("actividadReciente");
    const paginacion = document.getElementById("paginacionActividad");

    const total = actividadesInicio.length;
    const paginas = Math.max(1, Math.ceil(total / actividadesPorPagina));

    paginaActividad = Math.max(1, Math.min(paginaActividad, paginas));

    const inicio = (paginaActividad - 1) * actividadesPorPagina;
    const fin = Math.min(inicio + actividadesPorPagina, total);

    contenedor.replaceChildren();

    paginacion.hidden = total === 0;

    document.getElementById("infoActividad").textContent = total
      ? `Mostrando ${inicio + 1}–${fin} de ${total}`
      : "";

    document.getElementById("paginaActividad").textContent =
      `Página ${paginaActividad} de ${paginas}`;

    document.getElementById("anteriorActividad").disabled =
      paginaActividad === 1;

    document.getElementById("siguienteActividad").disabled =
      paginaActividad === paginas;

    if (!total) {
      const vacio = document.createElement("div");
      vacio.className = "empty-state";

      const titulo = document.createElement("h4");
      titulo.textContent = "Todavía no hay actividad registrada";

      vacio.appendChild(titulo);
      contenedor.appendChild(vacio);
      return;
    }

    const iconos = {
      cliente: "user-plus",
      cita: "calendar-plus",
      turno: "ticket",
    };

    actividadesInicio.slice(inicio, fin).forEach((item) => {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = "actividad-item";

      const icono = document.createElement("i");
      icono.dataset.lucide = iconos[item.tipo] || "activity";

      const contenido = document.createElement("div");
      contenido.className = "actividad-info";

      const descripcion = document.createElement("strong");
      descripcion.textContent = item.descripcion;

      const fecha = document.createElement("span");
      const registro = new Date(item.fecha);

      fecha.textContent = Number.isNaN(registro.getTime())
        ? "Fecha no disponible"
        : new Intl.DateTimeFormat("es-EC", {
            timeZone: "America/Guayaquil",
            dateStyle: "medium",
            timeStyle: "short",
          }).format(registro);

      contenido.append(descripcion, fecha);

      const flecha = document.createElement("i");
      flecha.dataset.lucide = "arrow-up-right";

      boton.append(icono, contenido, flecha);

      boton.addEventListener("click", () => {
        navegarA(item.destino);
      });

      contenedor.appendChild(boton);
    });

    if (window.lucide) window.lucide.createIcons();
  }

  document.getElementById("anteriorActividad").addEventListener("click", () => {
    paginaActividad--;
    mostrarActividadInicio();
  });

  document
    .getElementById("siguienteActividad")
    .addEventListener("click", () => {
      paginaActividad++;
      mostrarActividadInicio();
    });

  function mostrarActividadInicio() {
    const contenedor = document.getElementById("actividadReciente");
    const paginacion = document.getElementById("paginacionActividad");

    const total = actividadesInicio.length;
    const totalPaginas = Math.max(1, Math.ceil(total / actividadesPorPagina));

    paginaActividad = Math.max(1, Math.min(paginaActividad, totalPaginas));

    const inicio = (paginaActividad - 1) * actividadesPorPagina;
    const fin = Math.min(inicio + actividadesPorPagina, total);

    contenedor.replaceChildren();
    paginacion.hidden = total === 0;

    document.getElementById("infoActividad").textContent = total
      ? `Mostrando ${inicio + 1}–${fin} de ${total}`
      : "";

    document.getElementById("paginaActividad").textContent =
      `Página ${paginaActividad} de ${totalPaginas}`;

    document.getElementById("anteriorActividad").disabled =
      paginaActividad <= 1;

    document.getElementById("siguienteActividad").disabled =
      paginaActividad >= totalPaginas;

    if (total === 0) {
      const vacio = document.createElement("div");
      vacio.className = "empty-state";
      vacio.textContent = "Todavía no hay actividad registrada.";
      contenedor.appendChild(vacio);
      return;
    }

    const iconos = {
      cliente: "user-plus",
      cita: "calendar-plus",
      turno: "ticket",
    };

    actividadesInicio.slice(inicio, fin).forEach((item) => {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = "actividad-item";

      const icono = document.createElement("i");
      icono.setAttribute("data-lucide", iconos[item.tipo] || "activity");

      const contenido = document.createElement("div");
      contenido.className = "actividad-info";

      const descripcion = document.createElement("strong");
      descripcion.textContent = item.descripcion;

      const fecha = document.createElement("span");
      const registro = new Date(item.fecha);

      fecha.textContent = Number.isNaN(registro.getTime())
        ? "Fecha no disponible"
        : new Intl.DateTimeFormat("es-EC", {
            timeZone: "America/Guayaquil",
            dateStyle: "medium",
            timeStyle: "short",
          }).format(registro);

      contenido.append(descripcion, fecha);

      const flecha = document.createElement("i");
      flecha.setAttribute("data-lucide", "arrow-up-right");

      boton.append(icono, contenido, flecha);

      boton.addEventListener("click", () => {
        navegarA(item.destino);
      });

      contenedor.appendChild(boton);
    });

    if (window.lucide) window.lucide.createIcons();
  }

  document.getElementById("anteriorActividad").addEventListener("click", () => {
    if (paginaActividad > 1) {
      paginaActividad--;
      mostrarActividadInicio();
    }
  });

  document
    .getElementById("siguienteActividad")
    .addEventListener("click", () => {
      paginaActividad++;
      mostrarActividadInicio();
    });

  async function cargarDatosInicio() {
    const actividadContenedor = document.getElementById("actividadReciente");

    try {
      const respuesta = await fetch("/api/inicio", {
        credentials: "same-origin",
        cache: "no-store",
      });

      if (!respuesta.ok) {
        throw new Error("No fue posible consultar el Inicio.");
      }

      const datos = await respuesta.json();
      const resumen = datos.resumen;

      document.getElementById("totalClientesInicio").textContent =
        resumen.clientes;

      document.getElementById("totalCitasInicio").textContent = resumen.citas;

      document.getElementById("totalPendientesInicio").textContent =
        resumen.turnos_pendientes;

      document.getElementById("totalAtendidosInicio").textContent =
        resumen.atendidos;

      actividadesInicio = Array.isArray(datos.actividad)
        ? datos.actividad.slice(0, 10)
        : [];

      paginaActividad = 1;
      mostrarActividadInicio();
    } catch (error) {
      console.error("Error al cargar datos del Inicio:", error);

      actividadContenedor.replaceChildren();

      const aviso = document.createElement("p");
      aviso.className = "actividad-error";
      aviso.textContent =
        "No se pudo actualizar el resumen. Revisa la conexión.";

      actividadContenedor.appendChild(aviso);
    }
  }

  function mostrarVista(destino) {
    if (destino === "#inicio") {
      vistaInicio.hidden = false;
      vistaClientes.hidden = true;
      vistaCitas.hidden = true;
      vistaTurnos.hidden = true;
      vistaUsuarios.hidden = true;
      vistaPerfil.hidden = true;
      vistaReportes.hidden = true;

      encabezado.hidden = false;
      activarMenu("#inicio");

      // Actualizar las estadísticas cada vez que volvemos a Inicio.
      cargarDatosInicio();

      return;
    }

    if (destino === "#clientes") {
      vistaInicio.hidden = true;
      vistaClientes.hidden = false;
      vistaCitas.hidden = true;
      vistaTurnos.hidden = true;
      vistaUsuarios.hidden = true;
      vistaPerfil.hidden = true;
      vistaReportes.hidden = true;

      encabezado.hidden = true;
      activarMenu("#clientes");

      if (!marcoClientes.getAttribute("src")) {
        marcoClientes.src = marcoClientes.dataset.src;
      } else {
        marcoClientes.contentWindow.postMessage(
          { tipo: "ACTUALIZAR_CLIENTES" },
          window.location.origin,
        );
      }

      return;
    }

    if (destino === "#citas") {
      vistaInicio.hidden = true;
      vistaClientes.hidden = true;
      vistaCitas.hidden = false;
      vistaTurnos.hidden = true;
      vistaUsuarios.hidden = true;
      vistaPerfil.hidden = true;
      vistaReportes.hidden = true;

      encabezado.hidden = true;
      activarMenu("#citas");

      if (!marcoCitas.getAttribute("src")) {
        marcoCitas.src = marcoCitas.dataset.src;
      } else {
        marcoCitas.contentWindow.postMessage(
          { tipo: "ACTUALIZAR_CITAS" },
          window.location.origin,
        );
      }

      return;
    }

    if (destino === "#turnos") {
      vistaInicio.hidden = true;
      vistaClientes.hidden = true;
      vistaCitas.hidden = true;
      vistaTurnos.hidden = false;
      vistaUsuarios.hidden = true;
      vistaPerfil.hidden = true;
      vistaReportes.hidden = true;

      encabezado.hidden = true;
      activarMenu("#turnos");

      if (!marcoTurnos.getAttribute("src")) {
        marcoTurnos.src = marcoTurnos.dataset.src;
      } else {
        marcoTurnos.contentWindow.postMessage(
          { tipo: "ACTUALIZAR_TURNOS" },
          window.location.origin,
        );
      }

      return;
    }

    if (destino === "#usuarios") {
      if (rolSidebar.textContent !== "administrador") {
        navegarA("#inicio");
        return;
      }

      vistaInicio.hidden = true;
      vistaClientes.hidden = true;
      vistaCitas.hidden = true;
      vistaTurnos.hidden = true;
      vistaUsuarios.hidden = false;
      vistaPerfil.hidden = true;
      vistaReportes.hidden = true;

      encabezado.hidden = true;
      activarMenu("#usuarios");

      // Cargar Usuarios una sola vez
      if (marcoUsuarios.dataset.cargado !== "true") {
        marcoUsuarios.src = marcoUsuarios.dataset.src;
        marcoUsuarios.dataset.cargado = "true";
      } else {
        marcoUsuarios.contentWindow?.postMessage(
          { tipo: "ACTUALIZAR_USUARIOS" },
          window.location.origin,
        );
      }

      return;
    }

    if (destino === "#perfil") {
      vistaInicio.hidden = true;
      vistaClientes.hidden = true;
      vistaCitas.hidden = true;
      vistaTurnos.hidden = true;
      vistaUsuarios.hidden = true;
      vistaPerfil.hidden = false;
      encabezado.hidden = true;
      vistaReportes.hidden = true;

      opcionesMenu.forEach((opcion) => {
        opcion.classList.remove("active");
      });

      if (!marcoPerfil.getAttribute("src")) {
        marcoPerfil.src = marcoPerfil.dataset.src;
      } else {
        marcoPerfil.contentWindow?.postMessage(
          { tipo: "ACTUALIZAR_PERFIL" },
          window.location.origin,
        );
      }

      return;
    }

    if (destino === "#reportes") {
      if (rolSidebar.textContent !== "administrador") {
        mostrarVista("#inicio");
        return;
      }

      vistaInicio.hidden = true;
      vistaClientes.hidden = true;
      vistaCitas.hidden = true;
      vistaTurnos.hidden = true;
      vistaUsuarios.hidden = true;
      vistaPerfil.hidden = true;
      vistaReportes.hidden = false;

      encabezado.hidden = true;
      activarMenu("#reportes");

      if (!marcoReportes.getAttribute("src")) {
        marcoReportes.src = marcoReportes.dataset.src;
      } else {
        marcoReportes.contentWindow?.postMessage(
          { tipo: "ACTUALIZAR_REPORTES" },
          window.location.origin,
        );
      }

      return;
    }

    alert("Este módulo estará disponible próximamente.");
  }

  async function navegarA(destino) {
    const destinos = [
      "#inicio",
      "#clientes",
      "#citas",
      "#turnos",
      "#usuarios",
      "#perfil",
      "#reportes",
    ];

    if (!destinos.includes(destino)) return;

    // Primero comprobar que la sesión sigue vigente.
    const sesionValida = await window.SIGECIT_SEGURIDAD.comprobarSesion();

    if (!sesionValida) return;

    if (destino === "#usuarios" && rolSidebar.textContent !== "administrador") {
      return;
    }

    if (destino === "#reportes" && rolSidebar.textContent !== "administrador") {
      return;
    }

    // Registrar navegación únicamente después de verificar.
    if (window.location.hash !== destino) {
      history.pushState({ vista: destino }, "", destino);
    }

    // Mostrar módulo sin recargar toda la página.
    mostrarVista(destino);
  }

  // Atrás y Adelante del navegador

  window.addEventListener("popstate", async () => {
    const sesionValida = await window.SIGECIT_SEGURIDAD.comprobarSesion();

    if (!sesionValida) return;

    const destino = window.location.hash || "#inicio";

    const destinos = [
      "#inicio",
      "#clientes",
      "#citas",
      "#turnos",
      "#usuarios",
      "#perfil",
      "#reportes",
    ];

    if (!destinos.includes(destino)) {
      mostrarVista("#inicio");
      return;
    }

    if (destino === "#usuarios" && rolSidebar.textContent !== "administrador") {
      mostrarVista("#inicio");
      return;
    }

    if (destino === "#reportes" && rolSidebar.textContent !== "administrador") {
      mostrarVista("#inicio");
      return;
    }

    // No modificar el historial al retroceder
    mostrarVista(destino);
  });

  abrirMiPerfil.addEventListener("click", () => {
    navegarA("#perfil");
  });

  abrirMiPerfil.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      navegarA("#perfil");
    }
  });

  let abrirNuevoClientePendiente = false;
  let clientesListo = false;

  document.querySelectorAll(".quick-item[data-destino]").forEach((boton) => {
    boton.addEventListener("click", () => {
      const destino = boton.dataset.destino;

      if (boton.dataset.accion === "nuevo-cliente") {
        abrirNuevoClientePendiente = true;
      }

      navegarA(destino);

      if (
        abrirNuevoClientePendiente &&
        clientesListo &&
        marcoClientes.contentWindow
      ) {
        marcoClientes.contentWindow.postMessage(
          { tipo: "ABRIR_NUEVO_CLIENTE" },
          window.location.origin,
        );

        abrirNuevoClientePendiente = false;
      }
    });
  });

  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin) return;
    if (event.source !== marcoClientes.contentWindow) return;

    if (event.data?.tipo === "CLIENTES_LISTO") {
      clientesListo = true;

      if (abrirNuevoClientePendiente) {
        marcoClientes.contentWindow.postMessage(
          { tipo: "ABRIR_NUEVO_CLIENTE" },
          window.location.origin,
        );

        abrirNuevoClientePendiente = false;
      }
    }
  });

  opcionesMenu.forEach((opcion) => {
    opcion.addEventListener("click", (event) => {
      event.preventDefault();

      const destino = opcion.getAttribute("href");

      navegarA(destino);
    });
  });

  // Permitir entrar directamente a Inicio o Clientes
  // utilizando la dirección del navegador.
  const vistaInicial = window.location.hash;

  const destinosPermitidos = [
    "#inicio",
    "#clientes",
    "#citas",
    "#turnos",
    "#usuarios",
    "#perfil",
    "#reportes",
  ];

  const destinoInicial = destinosPermitidos.includes(vistaInicial)
    ? vistaInicial
    : "#inicio";

  if (window.location.hash !== destinoInicial) {
    history.replaceState({ vista: destinoInicial }, "", destinoInicial);
  }

  mostrarVista(destinoInicial);

  // =====================================
  // NOTIFICACIONES GLOBALES
  // =====================================

  function mostrarNotificacionGlobal(texto, exito = false) {
    const contenedor = document.getElementById("contenedorNotificaciones");

    if (!contenedor || !texto) return;

    const notificacion = document.createElement("div");
    notificacion.className = `notificacion-sigecit ${exito ? "exito" : "error"}`;

    const icono = document.createElement("span");
    icono.className = "icono-notificacion";
    icono.textContent = exito ? "✓" : "!";

    const contenido = document.createElement("span");
    contenido.textContent = texto;

    notificacion.append(icono, contenido);
    contenedor.appendChild(notificacion);

    const duracion = Math.min(8500, Math.max(5000, texto.length * 65));

    setTimeout(() => {
      notificacion.remove();
    }, duracion);
  }

  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin) return;

    const marcosPermitidos = [
      document.getElementById("marcoClientes"),
      document.getElementById("marcoCitas"),
      document.getElementById("marcoTurnos"),
      document.getElementById("marcoUsuarios"),
      document.getElementById("marcoPerfil"),
      document.getElementById("marcoReportes"),
    ].filter(Boolean);

    if (!marcosPermitidos.some((marco) => marco.contentWindow === event.source))
      return;

    if (event.data?.tipo === "NOTIFICACION_SIGECIT") {
      mostrarNotificacionGlobal(
        String(event.data.texto || ""),
        event.data.exito === true,
      );
    }
  });

  // =====================================
  // ALTURA AUTOMÁTICA DE LOS MÓDULOS
  // =====================================

  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin) return;
    if (event.data?.tipo !== "ALTURA_MODULO") return;

    const marcos = {
      clientes: document.getElementById("marcoClientes"),
      citas: document.getElementById("marcoCitas"),
      turnos: document.getElementById("marcoTurnos"),
      usuarios: document.getElementById("marcoUsuarios"),
      perfil: document.getElementById("marcoPerfil"),
      reportes: document.getElementById("marcoReportes"),
    };

    const marco = marcos[event.data.modulo];
    if (!marco || event.source !== marco.contentWindow) return;

    const altura = Number(event.data.altura);

    if (!Number.isFinite(altura) || altura < 100 || altura > 100000) {
      return;
    }

    marco.style.height = `${Math.ceil(altura)}px`;
  });
});
