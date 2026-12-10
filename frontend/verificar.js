document.addEventListener("DOMContentLoaded", () => {
  if (window.lucide) window.lucide.createIcons();

  const formulario = document.getElementById("verificarForm");
  const codigo = document.getElementById("codigo");
  const mensaje = document.getElementById("mensajeVerificacion");
  const boton = formulario.querySelector('button[type="submit"]');

  const reenviar = document.getElementById("reenviarCodigo");
  const mensajeReenvio = document.getElementById("mensajeReenvio");

  const correo = sessionStorage.getItem("sigecit_recuperacion_correo");

  if (!correo) {
    window.location.replace("/recuperar.html");
    return;
  }

  function mostrarMensaje(texto, exito = false) {
    mensaje.textContent = texto;
    mensaje.style.color = exito ? "#15803d" : "#dc2626";
  }

  codigo.addEventListener("input", () => {
    codigo.value = codigo.value.replace(/\D/g, "").slice(0, 6);
  });

  formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    const valor = codigo.value.trim();

    if (!/^\d{6}$/.test(valor)) {
      mostrarMensaje("El código debe contener exactamente seis números.");
      return;
    }

    boton.disabled = true;
    mostrarMensaje("");

    try {
      const respuesta = await fetch("/api/recuperacion/verificar", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          correo,
          codigo: valor,
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(datos.mensaje || "El código no pudo verificarse.");
      }

      if (!datos.token) {
        throw new Error("No se recibió la autorización de recuperación.");
      }

      sessionStorage.setItem("sigecit_recuperacion_token", datos.token);

      window.location.assign("/nueva-contrasena.html");
    } catch (error) {
      mostrarMensaje(error.message);
    } finally {
      boton.disabled = false;
    }
  });

  // El backend permite solicitar otro código
  // después de un intervalo mínimo de 60 segundos.
  let segundos = 60;

  function actualizarReenvio() {
    if (segundos > 0) {
      reenviar.disabled = true;
      mensajeReenvio.textContent = `Puedes solicitar otro código en ${segundos} segundos.`;
    } else {
      reenviar.disabled = false;
      mensajeReenvio.textContent = "";
    }
  }

  actualizarReenvio();

  const intervalo = setInterval(() => {
    if (segundos > 0) {
      segundos--;
      actualizarReenvio();
    } else {
      clearInterval(intervalo);
    }
  }, 1000);

  reenviar.addEventListener("click", async () => {
    reenviar.disabled = true;
    mostrarMensaje("");

    try {
      const respuesta = await fetch("/api/recuperacion/solicitar", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ correo }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(datos.mensaje || "No se pudo solicitar otro código.");
      }

      codigo.value = "";

      segundos = 60;
      actualizarReenvio();

      mostrarMensaje(datos.mensaje, true);
    } catch (error) {
      mostrarMensaje(error.message);
      reenviar.disabled = false;
    }
  });
});
