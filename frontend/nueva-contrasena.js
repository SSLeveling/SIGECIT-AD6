document.addEventListener("DOMContentLoaded", () => {
  if (window.lucide) window.lucide.createIcons();

  const formulario = document.getElementById("nuevaContrasenaForm");
  const mensaje = document.getElementById("mensajeNueva");
  const boton = formulario.querySelector('button[type="submit"]');

  const correo = sessionStorage.getItem("sigecit_recuperacion_correo");
  const token = sessionStorage.getItem("sigecit_recuperacion_token");

  if (!correo || !token) {
    window.location.replace("/recuperar.html");
    return;
  }

  function mostrarMensaje(texto, exito = false) {
    mensaje.textContent = texto;
    mensaje.style.color = exito ? "#15803d" : "#dc2626";
  }

  // Mostrar u ocultar contraseñas
  document.querySelectorAll(".toggle-password").forEach((botonOjo) => {
    botonOjo.addEventListener("click", () => {
      const campo = document.getElementById(botonOjo.dataset.target);

      if (!campo) return;

      const mostrar = campo.type === "password";
      campo.type = mostrar ? "text" : "password";

      botonOjo.setAttribute(
        "aria-label",
        mostrar ? "Ocultar contraseña" : "Mostrar contraseña",
      );

      botonOjo.setAttribute("aria-pressed", String(mostrar));

      botonOjo.replaceChildren();

      const icono = document.createElement("i");
      icono.setAttribute("data-lucide", mostrar ? "eye-off" : "eye");
      botonOjo.appendChild(icono);

      if (window.lucide) window.lucide.createIcons();
    });
  });

  formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    const contrasenaNueva = document.getElementById("nuevaContrasena").value;

    const confirmarContrasena = document.getElementById("confirmarNueva").value;

    if (contrasenaNueva !== confirmarContrasena) {
      mostrarMensaje("Las contraseñas nuevas no coinciden.");
      return;
    }

    const valida =
      contrasenaNueva.length >= 8 &&
      new TextEncoder().encode(contrasenaNueva).length <= 72 &&
      /[A-Z]/.test(contrasenaNueva) &&
      /[a-z]/.test(contrasenaNueva) &&
      /[0-9]/.test(contrasenaNueva) &&
      /[^A-Za-z0-9]/.test(contrasenaNueva);

    if (!valida) {
      mostrarMensaje(
        "La nueva contraseña debe tener mínimo 8 caracteres, " +
          "una mayúscula, una minúscula, un número y un símbolo.",
      );
      return;
    }

    boton.disabled = true;
    mostrarMensaje("");

    try {
      const respuesta = await fetch("/api/recuperacion/restablecer", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          correo,
          token,
          contrasenaNueva,
          confirmarContrasena,
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          datos.mensaje || "No fue posible actualizar la contraseña.",
        );
      }

      sessionStorage.removeItem("sigecit_recuperacion_correo");
      sessionStorage.removeItem("sigecit_recuperacion_token");

      formulario.reset();

      // Mostrar el mensaje de éxito.
      mostrarMensaje(
        "Contraseña restablecida correctamente. Serás redirigido al inicio de sesión.",
        true,
      );

      // Evitar nuevos envíos.
      boton.disabled = true;

      // Ocultar los campos del formulario tras el cambio exitoso.
      formulario.querySelectorAll(".form-group").forEach((campo) => {
        campo.hidden = true;
      });

      boton.hidden = true;

      // Redirigir automáticamente después de 4 segundos.
      setTimeout(() => {
        window.location.replace("/index.html");
      }, 4000);
    } catch (error) {
      mostrarMensaje(error.message);
    }
  });
});
