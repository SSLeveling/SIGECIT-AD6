document.addEventListener("DOMContentLoaded", async () => {
  const $ = (id) => document.getElementById(id);

  const dashboard = $("dashboard");
  const cargando = $("cargando");
  const modalContrasena = $("modalContrasena");
  const modalCorreo = $("modalCorreo");

  let perfil = null;

  function iconos() {
    if (window.lucide) window.lucide.createIcons();
  }

  function avisar(texto, exito = false) {
    if (window.parent !== window) {
      window.parent.postMessage(
        {
          tipo: "NOTIFICACION_SIGECIT",
          texto,
          exito,
        },
        window.location.origin,
      );
    } else {
      const elemento = $("mensajePerfil");
      elemento.textContent = texto;
      elemento.style.color = exito ? "#15803d" : "#dc2626";
    }
  }

  function mensajeFormulario(id, texto, exito = false) {
    const elemento = $(id);

    elemento.textContent = texto;
    elemento.classList.remove("mensaje-proceso", "mensaje-error");

    if (texto) {
      elemento.classList.add(exito ? "mensaje-proceso" : "mensaje-error");
    }
  }

  async function peticion(url, opciones = {}) {
    const respuesta = await fetch(url, {
      credentials: "same-origin",
      cache: "no-store",
      ...opciones,
    });

    if (respuesta.status === 401) {
      window.top.location.replace("/index.html");
      throw new Error("Tu sesión ha expirado.");
    }

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      const error = new Error(
        datos.mensaje || "No fue posible realizar la operación.",
      );
      error.status = respuesta.status;
      throw error;
    }

    return datos;
  }

  async function cargarPerfil() {
    const datos = await peticion("/api/perfil");
    perfil = datos.perfil;

    $("perfilNombre").textContent = perfil.nombre;
    $("perfilCorreo").textContent = perfil.correo;
    $("perfilRol").textContent = perfil.rol;
    $("perfilEstado").textContent = perfil.estado;
    $("correoActualTexto").textContent = perfil.correo;
  }

  function cerrarContrasena() {
    modalContrasena.hidden = true;
    $("formularioContrasena").reset();
    mensajeFormulario("mensajeContrasena", "");
  }

  $("abrirContrasena").addEventListener("click", () => {
    $("formularioContrasena").reset();
    mensajeFormulario("mensajeContrasena", "");
    modalContrasena.hidden = false;
    $("contrasenaActual").focus();
  });

  $("cerrarContrasena").addEventListener("click", cerrarContrasena);
  $("cancelarContrasena").addEventListener("click", cerrarContrasena);

  $("formularioContrasena").addEventListener("submit", async (event) => {
    event.preventDefault();

    const contrasenaActual = $("contrasenaActual").value;
    const contrasenaNueva = $("contrasenaNueva").value;
    const confirmarContrasena = $("confirmarContrasena").value;

    if (!contrasenaActual.trim()) {
      mensajeFormulario("mensajeContrasena", "Ingresa tu contraseña actual.");
      return;
    }

    if (contrasenaNueva !== confirmarContrasena) {
      mensajeFormulario(
        "mensajeContrasena",
        "Las contraseñas nuevas no coinciden.",
      );
      return;
    }

    const requisitosValidos =
      contrasenaNueva.length >= 8 &&
      new TextEncoder().encode(contrasenaNueva).length <= 72 &&
      /[A-Z]/.test(contrasenaNueva) &&
      /[a-z]/.test(contrasenaNueva) &&
      /[0-9]/.test(contrasenaNueva) &&
      /[^A-Za-z0-9]/.test(contrasenaNueva);

    if (!requisitosValidos) {
      mensajeFormulario(
        "mensajeContrasena",
        "La nueva contraseña no cumple los requisitos de seguridad: mínimo 8 caracteres, una mayúscula, una minúscula, un número y un símbolo.",
      );
      return;
    }

    const boton = $("guardarContrasena");
    boton.disabled = true;
    mensajeFormulario("mensajeContrasena", "");

    try {
      const resultado = await peticion("/api/perfil/contrasena", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contrasenaActual,
          contrasenaNueva,
          confirmarContrasena,
        }),
      });

      cerrarContrasena();
      avisar(resultado.mensaje, true);
    } catch (error) {
      mensajeFormulario("mensajeContrasena", error.message);
    } finally {
      boton.disabled = false;
    }
  });

  function cerrarCorreo() {
    modalCorreo.hidden = true;
    $("formularioCodigoActual").reset();
    $("formularioCorreoNuevo").reset();
    $("formularioCodigoNuevo").reset();
    mensajeFormulario("mensajeCorreo", "");
  }

  $("abrirCorreo").addEventListener("click", () => {
    $("correoActualTexto").textContent = perfil.correo;

    $("pasoCorreoActual").hidden = false;
    $("pasoCorreoNuevo").hidden = true;
    $("pasoCodigoNuevo").hidden = true;
    $("formularioCodigoActual").hidden = true;

    modalCorreo.hidden = false;
  });

  $("cerrarCorreo").addEventListener("click", cerrarCorreo);
  $("cancelarCorreo").addEventListener("click", cerrarCorreo);

  async function ejecutarCorreo(url, datos = {}) {
    return peticion(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(datos),
    });
  }

  $("solicitarCodigoActual").addEventListener("click", async () => {
    const boton = $("solicitarCodigoActual");
    boton.disabled = true;

    try {
      const resultado = await ejecutarCorreo(
        "/api/perfil/correo/solicitar-actual",
      );

      $("formularioCodigoActual").hidden = false;
      mensajeFormulario("mensajeCorreo", resultado.mensaje, true);
    } catch (error) {
      mensajeFormulario("mensajeCorreo", error.message);
    } finally {
      boton.disabled = false;
    }
  });

  $("formularioCodigoActual").addEventListener("submit", async (event) => {
    event.preventDefault();

    const codigo = $("codigoActual").value.trim();
    const boton = event.submitter;
    if (boton) boton.disabled = true;

    try {
      const resultado = await ejecutarCorreo(
        "/api/perfil/correo/verificar-actual",
        { codigo },
      );

      $("pasoCorreoActual").hidden = true;
      $("pasoCorreoNuevo").hidden = false;

      mensajeFormulario("mensajeCorreo", resultado.mensaje, true);
    } catch (error) {
      mensajeFormulario("mensajeCorreo", error.message);
    } finally {
      if (boton) boton.disabled = false;
    }
  });

  $("formularioCorreoNuevo").addEventListener("submit", async (event) => {
    event.preventDefault();

    const correoNuevo = $("correoNuevo").value.trim().toLowerCase();
    const boton = event.submitter;
    if (boton) boton.disabled = true;

    try {
      const resultado = await ejecutarCorreo(
        "/api/perfil/correo/solicitar-nuevo",
        { correoNuevo },
      );

      $("pasoCorreoNuevo").hidden = true;
      $("pasoCodigoNuevo").hidden = false;

      mensajeFormulario("mensajeCorreo", resultado.mensaje, true);
    } catch (error) {
      mensajeFormulario("mensajeCorreo", error.message);
    } finally {
      if (boton) boton.disabled = false;
    }
  });

  $("formularioCodigoNuevo").addEventListener("submit", async (event) => {
    event.preventDefault();

    const codigo = $("codigoNuevo").value.trim();
    const boton = event.submitter;
    if (boton) boton.disabled = true;

    try {
      const resultado = await ejecutarCorreo(
        "/api/perfil/correo/confirmar-nuevo",
        { codigo },
      );

      cerrarCorreo();
      await cargarPerfil();
      avisar(resultado.mensaje, true);
    } catch (error) {
      mensajeFormulario("mensajeCorreo", error.message);
    } finally {
      if (boton) boton.disabled = false;
    }
  });

  function animarEntrada() {
    const contenido = document.querySelector(".perfil-main");
    if (!contenido) return;

    contenido.style.animation = "none";
    void contenido.offsetWidth;
    contenido.style.animation = "entradaSuave 0.45s ease-out both";
  }

  window.addEventListener("message", async (event) => {
    if (event.origin !== window.location.origin) return;
    if (event.source !== window.parent) return;
    if (event.data?.tipo !== "ACTUALIZAR_PERFIL") return;

    animarEntrada();

    try {
      await cargarPerfil();
    } catch (error) {
      avisar(error.message);
    }
  });

  function ajustarAltura() {
    if (window.parent === window) return;

    let ultimaAltura = 0;

    const actualizar = () => {
      if (dashboard.hidden) return;

      const contenido = document.querySelector(".perfil-main");
      if (!contenido) return;

      const altura = Math.ceil(
        contenido.getBoundingClientRect().bottom -
          document.documentElement.getBoundingClientRect().top +
          16,
      );

      if (altura < 100 || altura === ultimaAltura) return;
      ultimaAltura = altura;

      window.parent.postMessage(
        {
          tipo: "ALTURA_MODULO",
          modulo: "perfil",
          altura,
        },
        window.location.origin,
      );
    };

    const contenido = document.querySelector(".perfil-main");

    if (contenido) {
      new ResizeObserver(actualizar).observe(contenido);
    }

    requestAnimationFrame(actualizar);
    window.addEventListener("load", actualizar);
  }

  function ajustarModales() {
    if (window.parent === window) return;

    const modales = document.querySelectorAll(".perfil-overlay");

    function actualizar() {
      const marco = window.frameElement;
      if (!marco) return;

      const rect = marco.getBoundingClientRect();
      const altoPantalla = window.parent.innerHeight;
      const inicio = Math.max(0, -rect.top);

      const altoVisible = Math.max(
        0,
        Math.min(altoPantalla - Math.max(0, rect.top), rect.height - inicio),
      );

      modales.forEach((modal) => {
        if (modal.hidden) return;

        modal.style.top = `${inicio}px`;
        modal.style.height = `${altoVisible}px`;

        const tarjeta = modal.querySelector(".perfil-modal");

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

  ajustarAltura();
  ajustarModales();

  try {
    await cargarPerfil();

    dashboard.hidden = false;
    cargando.hidden = true;
    iconos();
  } catch (error) {
    console.error("Error al cargar perfil:", error);
    cargando.hidden = true;
    avisar(error.message);
  }

  function inicializarTogglePassword() {
    document.querySelectorAll(".toggle-password").forEach((boton) => {
      boton.addEventListener("click", () => {
        const input = document.getElementById(boton.dataset.target);

        if (!input) return;

        const mostrar = input.type === "password";

        input.type = mostrar ? "text" : "password";

        boton.setAttribute(
          "aria-label",
          mostrar ? "Ocultar contraseña" : "Mostrar contraseña",
        );

        boton.replaceChildren();

        const icono = document.createElement("i");
        icono.setAttribute("data-lucide", mostrar ? "eye-off" : "eye");
        boton.appendChild(icono);

        if (window.lucide) {
          window.lucide.createIcons();
        }
      });
    });
  }

  inicializarTogglePassword();
});
