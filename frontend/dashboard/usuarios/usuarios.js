document.addEventListener("DOMContentLoaded", async () => {
  const $ = (id) => document.getElementById(id);

  const dashboard = $("dashboard");
  const cargando = $("cargando");
  const tabla = $("tablaUsuarios");
  const buscar = $("buscarUsuario");
  const mensaje = $("mensajeUsuarios");

  const modal = $("modalUsuario");
  const formulario = $("formularioUsuario");
  const modalContrasena = $("modalContrasena");
  const formularioContrasena = $("formularioContrasena");

  let usuarios = [];
  let usuarioEditando = null;
  let usuarioClave = null;
  let paginaActual = 1;

  const limite = 10;

  function iconos() {
    if (window.lucide) window.lucide.createIcons();
  }

  function notificar(texto, exito = false) {
    if (!texto) return;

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
      mensaje.textContent = texto;
      mensaje.style.color = exito ? "#15803d" : "#dc2626";
    }
  }

  function errorFormulario(elemento, texto = "") {
    elemento.textContent = texto;
    elemento.style.color = "#dc2626";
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
      throw new Error("Sesión expirada.");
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

  function crearCelda(valor) {
    const td = document.createElement("td");
    td.textContent = valor ?? "—";
    return td;
  }

  function crearBoton(icono, titulo, clase, accion) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = `btn-accion ${clase}`;
    boton.title = titulo;
    boton.setAttribute("aria-label", titulo);

    const i = document.createElement("i");
    i.dataset.lucide = icono;

    boton.appendChild(i);
    boton.addEventListener("click", accion);
    return boton;
  }

  function mostrarUsuarios() {
    const busqueda = buscar.value.trim().toLocaleLowerCase("es");
    const rol = $("filtrarRol").value;
    const estado = $("filtrarEstado").value;
    const orden = $("ordenarUsuarios").value;

    const filtrados = usuarios
      .filter((usuario) => {
        const texto = [usuario.nombre, usuario.correo]
          .join(" ")
          .toLocaleLowerCase("es");

        return (
          texto.includes(busqueda) &&
          (!rol || usuario.rol === rol) &&
          (!estado || usuario.estado === estado)
        );
      })
      .sort((a, b) =>
        orden === "asc"
          ? Number(a.id_usuario) - Number(b.id_usuario)
          : Number(b.id_usuario) - Number(a.id_usuario),
      );

    const paginas = Math.max(1, Math.ceil(filtrados.length / limite));
    paginaActual = Math.max(1, Math.min(paginaActual, paginas));

    const inicio = (paginaActual - 1) * limite;
    const fin = Math.min(inicio + limite, filtrados.length);

    $("infoPaginaUsuarios").textContent = filtrados.length
      ? `Mostrando ${inicio + 1}–${fin} de ${filtrados.length} registros`
      : "No hay registros";

    $("paginaUsuarios").textContent = `Página ${paginaActual} de ${paginas}`;

    $("anteriorUsuarios").disabled = paginaActual <= 1;
    $("siguienteUsuarios").disabled = paginaActual >= paginas;

    tabla.replaceChildren();

    if (!filtrados.length) {
      const tr = document.createElement("tr");
      const td = crearCelda("No se encontraron usuarios.");
      td.colSpan = 5;
      td.className = "empty-table";
      tr.appendChild(td);
      tabla.appendChild(tr);
      return;
    }

    filtrados.slice(inicio, fin).forEach((usuario) => {
      const tr = document.createElement("tr");

      const nombre = document.createElement("td");
      const strong = document.createElement("strong");
      strong.className = "usuario-nombre";
      strong.textContent = usuario.nombre;

      const id = document.createElement("small");
      id.className = "usuario-id";
      id.textContent = `ID: ${usuario.id_usuario}`;

      nombre.append(strong, id);

      const rolCelda = document.createElement("td");
      const rolBadge = document.createElement("span");
      rolBadge.className = "rol-badge";
      rolBadge.textContent = usuario.rol;
      rolCelda.appendChild(rolBadge);

      const estadoCelda = document.createElement("td");
      const estadoBadge = document.createElement("span");
      estadoBadge.className = `estado-badge ${usuario.estado}`;
      estadoBadge.textContent = usuario.estado;
      estadoCelda.appendChild(estadoBadge);

      const acciones = document.createElement("td");
      const grupo = document.createElement("div");
      grupo.className = "acciones-usuario";

      // Las cuentas administrativas no se modifican aquí.
      if (usuario.rol === "empleado") {
        grupo.append(
          crearBoton("pencil", "Editar usuario", "", () =>
            abrirEdicion(usuario),
          ),
          crearBoton("key-round", "Cambiar contraseña", "clave", () =>
            abrirContrasena(usuario),
          ),
        );

        const activo = usuario.estado === "activo";

        grupo.appendChild(
          crearBoton(
            activo ? "user-x" : "user-check",
            activo ? "Desactivar usuario" : "Activar usuario",
            activo ? "desactivar" : "activar",
            () => modificarEstado(usuario),
          ),
        );
      } else {
        grupo.textContent = "Protegido";
      }

      acciones.appendChild(grupo);

      tr.append(
        nombre,
        crearCelda(usuario.correo),
        rolCelda,
        estadoCelda,
        acciones,
      );

      tabla.appendChild(tr);
    });

    iconos();
  }

  async function cargarUsuarios() {
    const datos = await peticion("/api/usuarios");
    usuarios = Array.isArray(datos.usuarios) ? datos.usuarios : [];
    mostrarUsuarios();
  }

  function reiniciarPagina() {
    paginaActual = 1;
    mostrarUsuarios();
  }

  buscar.addEventListener("input", reiniciarPagina);
  $("filtrarRol").addEventListener("change", reiniciarPagina);
  $("filtrarEstado").addEventListener("change", reiniciarPagina);
  $("ordenarUsuarios").addEventListener("change", reiniciarPagina);

  $("anteriorUsuarios").addEventListener("click", () => {
    if (paginaActual > 1) {
      paginaActual--;
      mostrarUsuarios();
    }
  });

  $("siguienteUsuarios").addEventListener("click", () => {
    paginaActual++;
    mostrarUsuarios();
  });

  function cerrarModal() {
    modal.hidden = true;
    usuarioEditando = null;
    formulario.reset();
    errorFormulario($("mensajeFormularioUsuario"));
  }

  $("cerrarModalUsuario").addEventListener("click", cerrarModal);
  $("cancelarUsuario").addEventListener("click", cerrarModal);

  $("nuevoUsuario").addEventListener("click", () => {
    usuarioEditando = null;
    formulario.reset();

    $("tituloModalUsuario").textContent = "Registrar empleado";
    $("guardarUsuario").querySelector("span").textContent = "Guardar empleado";

    $("campoContrasena").hidden = false;
    $("contrasenaUsuario").required = true;

    errorFormulario($("mensajeFormularioUsuario"));

    modal.hidden = false;
    $("nombreUsuario").focus();
  });

  function abrirEdicion(usuario) {
    usuarioEditando = usuario.id_usuario;

    formulario.reset();
    $("nombreUsuario").value = usuario.nombre;
    $("correoUsuario").value = usuario.correo;

    $("tituloModalUsuario").textContent =
      `Editar empleado #${usuario.id_usuario}`;

    $("guardarUsuario").querySelector("span").textContent = "Guardar cambios";

    $("campoContrasena").hidden = true;
    $("contrasenaUsuario").required = false;

    errorFormulario($("mensajeFormularioUsuario"));

    modal.hidden = false;
    $("nombreUsuario").focus();
  }

  formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    const nombre = $("nombreUsuario").value.trim().replace(/\s+/g, " ");
    const correo = $("correoUsuario").value.trim().toLowerCase();
    const contrasena = $("contrasenaUsuario").value;

    const editando = usuarioEditando !== null;

    const datos = editando
      ? { nombre, correo }
      : { nombre, correo, contrasena };

    const url = editando
      ? `/api/usuarios/${usuarioEditando}`
      : "/api/usuarios/registro";

    const boton = $("guardarUsuario");
    boton.disabled = true;

    try {
      const resultado = await peticion(url, {
        method: editando ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });

      cerrarModal();
      await cargarUsuarios();

      notificar(resultado.mensaje, true);
    } catch (error) {
      errorFormulario($("mensajeFormularioUsuario"), error.message);
    } finally {
      boton.disabled = false;
    }
  });

  function cerrarModalContrasena() {
    modalContrasena.hidden = true;
    usuarioClave = null;
    formularioContrasena.reset();
    errorFormulario($("mensajeFormularioContrasena"));
  }

  $("cerrarContrasena").addEventListener("click", cerrarModalContrasena);
  $("cancelarContrasena").addEventListener("click", cerrarModalContrasena);

  function abrirContrasena(usuario) {
    usuarioClave = usuario.id_usuario;
    formularioContrasena.reset();

    $("subtituloContrasena").textContent =
      `Nueva contraseña para ${usuario.nombre}.`;

    errorFormulario($("mensajeFormularioContrasena"));
    modalContrasena.hidden = false;
    $("nuevaContrasena").focus();
  }

  formularioContrasena.addEventListener("submit", async (event) => {
    event.preventDefault();

    const contrasena = $("nuevaContrasena").value;
    const confirmar = $("confirmarContrasena").value;

    if (contrasena !== confirmar) {
      errorFormulario(
        $("mensajeFormularioContrasena"),
        "Las contraseñas no coinciden.",
      );
      return;
    }

    const boton = $("guardarContrasena");
    boton.disabled = true;

    try {
      const resultado = await peticion(
        `/api/usuarios/${usuarioClave}/contrasena`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contrasena }),
        },
      );

      cerrarModalContrasena();
      notificar(resultado.mensaje, true);
    } catch (error) {
      errorFormulario($("mensajeFormularioContrasena"), error.message);
    } finally {
      boton.disabled = false;
    }
  });

  function confirmarAccion(texto) {
    return new Promise((resolve) => {
      const modalConfirmacion = $("modalConfirmacionUsuario");
      const aceptar = $("aceptarConfirmacionUsuario");
      const volver = $("volverConfirmacionUsuario");

      $("textoConfirmacionUsuario").textContent = texto;
      modalConfirmacion.hidden = false;

      function cerrar(valor) {
        modalConfirmacion.hidden = true;
        aceptar.removeEventListener("click", si);
        volver.removeEventListener("click", no);
        document.removeEventListener("keydown", escape);
        resolve(valor);
      }

      function si() {
        cerrar(true);
      }
      function no() {
        cerrar(false);
      }

      function escape(event) {
        if (event.key === "Escape") cerrar(false);
      }

      aceptar.addEventListener("click", si);
      volver.addEventListener("click", no);
      document.addEventListener("keydown", escape);

      aceptar.focus();
    });
  }

  async function modificarEstado(usuario) {
    const nuevoEstado = usuario.estado === "activo" ? "inactivo" : "activo";

    const confirmado = await confirmarAccion(
      `¿Deseas cambiar el estado de ${usuario.nombre} a ${nuevoEstado}?`,
    );

    if (!confirmado) return;

    try {
      const resultado = await peticion(
        `/api/usuarios/${usuario.id_usuario}/estado`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ estado: nuevoEstado }),
        },
      );

      await cargarUsuarios();
      notificar(resultado.mensaje, true);
    } catch (error) {
      notificar(error.message, false);
    }
  }

  // ACTUALIZACIÓN SILENCIOSA AL REGRESAR AL MÓDULO

  window.addEventListener("message", async (event) => {
    if (event.origin !== window.location.origin) return;
    if (event.source !== window.parent) return;
    if (event.data?.tipo !== "ACTUALIZAR_USUARIOS") return;

    const contenido = document.querySelector(".usuarios-main");

    if (contenido) {
      contenido.style.animation = "none";
      void contenido.offsetWidth;
      contenido.style.animation = "entradaSuave 0.45s ease-out both";
    }

    try {
      await cargarUsuarios();
    } catch (error) {
      notificar(error.message);
    }
  });

  // ALTURA AUTOMÁTICA DEL IFRAME

  function activarAlturaAutomatica() {
    if (window.parent === window) return;

    let ultimaAltura = 0;

    const actualizar = () => {
      const contenido = document.querySelector(".usuarios-main");
      if (!contenido || dashboard.hidden) return;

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
          modulo: "usuarios",
          altura,
        },
        window.location.origin,
      );
    };

    const contenido = document.querySelector(".usuarios-main");
    if (contenido) new ResizeObserver(actualizar).observe(contenido);

    requestAnimationFrame(actualizar);
    window.addEventListener("load", actualizar);
  }

  activarAlturaAutomatica();

  // CENTRAR LOS MODALES EN EL ÁREA VISIBLE

  function ajustarModalesVisibles() {
    if (window.parent === window) return;

    const modales = document.querySelectorAll(".usuarios-overlay");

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

        const tarjeta = modal.querySelector(".usuarios-modal");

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
    actualizar();
  }

  ajustarModalesVisibles();

  // VERIFICAR SESIÓN ANTES DE MOSTRAR DATOS

  try {
    const sesion = await peticion("/api/auth/mi-sesion");

    if (sesion.usuario?.rol !== "administrador") {
      window.top.location.replace("/dashboard/index.html");
      return;
    }

    await cargarUsuarios();

    dashboard.hidden = false;
    cargando.hidden = true;
    iconos();
  } catch (error) {
    console.error("Error al cargar Usuarios:", error);
    cargando.hidden = true;

    if (error.status === 403) {
      window.top.location.replace("/dashboard/index.html");
    } else {
      notificar("No fue posible cargar el módulo de Usuarios.");
    }
  }
});
