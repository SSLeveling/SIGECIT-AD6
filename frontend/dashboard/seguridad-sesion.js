(() => {
  "use strict";

  let redirigiendo = false;
  const fetchOriginal = window.fetch.bind(window);

  function cerrarSesionRevocada() {
    if (redirigiendo) return;

    redirigiendo = true;

    // Si estamos dentro de un iframe, cerrar el panel completo.
    const ventanaPrincipal = window.top;

    try {
      ventanaPrincipal.location.replace("/index.html");
    } catch {
      window.location.replace("/index.html");
    }
  }

  // Observar las respuestas de todas las peticiones API.
  window.fetch = async function (recurso, opciones) {
    const respuesta = await fetchOriginal(recurso, opciones);

    const ruta =
      typeof recurso === "string"
        ? recurso
        : recurso instanceof URL
          ? recurso.href
          : recurso?.url || "";

    const url = new URL(ruta, window.location.href);

    // Solo actuar sobre la API de nuestro propio servidor.
    if (
      url.origin === window.location.origin &&
      url.pathname.startsWith("/api/") &&
      respuesta.status === 401
    ) {
      cerrarSesionRevocada();
    }

    return respuesta;
  };

  async function comprobarSesion() {
    if (redirigiendo) return false;

    try {
      const respuesta = await window.fetch("/api/auth/mi-sesion", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });

      if (respuesta.status === 401) {
        cerrarSesionRevocada();
        return false;
      }

      if (!respuesta.ok) {
        return false;
      }

      const datos = await respuesta.json();
      return Boolean(datos.usuario?.id_usuario);
    } catch (error) {
      console.error("No fue posible comprobar la sesión:", error);
      return false;
    }
  }

  // Para utilizar desde dashboard.js.
  window.SIGECIT_SEGURIDAD = {
    comprobarSesion,
    cerrarSesionRevocada,
  };
})();
