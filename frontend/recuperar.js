document.addEventListener("DOMContentLoaded", () => {
  if (window.lucide) window.lucide.createIcons();

  const formulario = document.getElementById("recuperarForm");
  const mensaje = document.getElementById("mensajeRecuperacion");
  const correoInput = document.getElementById("correoRecuperacion");
  const boton = formulario.querySelector('button[type="submit"]');

  function mostrarMensaje(texto, exito = false) {
    mensaje.textContent = texto;
    mensaje.style.color = exito ? "#15803d" : "#dc2626";
  }

  formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!correoInput.checkValidity()) {
      mostrarMensaje("Ingresa un correo electrónico válido.");
      return;
    }

    const correo = correoInput.value.trim().toLowerCase();

    if (
      correo.length > 150 ||
      !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(correo)
    ) {
      mostrarMensaje("Ingresa un correo electrónico válido.");
      return;
    }

    boton.disabled = true;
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
        throw new Error(datos.mensaje || "No fue posible enviar la solicitud.");
      }

      sessionStorage.setItem("sigecit_recuperacion_correo", correo);
      sessionStorage.removeItem("sigecit_recuperacion_token");

      mostrarMensaje(datos.mensaje, true);

      setTimeout(() => {
        window.location.assign("/verificar.html");
      }, 3000);
    } catch (error) {
      mostrarMensaje(error.message);
    } finally {
      boton.disabled = false;
    }
  });
});
