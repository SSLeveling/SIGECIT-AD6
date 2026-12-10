document.addEventListener("DOMContentLoaded", () => {
  // Activar iconos
  if (window.lucide) {
    lucide.createIcons();
  }

  const formulario = document.getElementById("registroForm");
  const mensaje = document.getElementById("mensajeRegistro");
  const botonEnviar = formulario.querySelector('button[type="submit"]');

  // MOSTRAR Y OCULTAR CONTRASEÑAS

  document.querySelectorAll(".toggle-password").forEach((boton) => {
    boton.addEventListener("click", () => {
      const campo = document.getElementById(boton.dataset.target);

      if (!campo) return;

      const visible = campo.type === "password";

      campo.type = visible ? "text" : "password";

      boton.setAttribute(
        "aria-label",
        visible ? "Ocultar contraseña" : "Mostrar contraseña",
      );

      boton.setAttribute("aria-pressed", String(visible));

      boton.innerHTML = visible
        ? '<i data-lucide="eye-off"></i>'
        : '<i data-lucide="eye"></i>';

      if (window.lucide) {
        lucide.createIcons();
      }
    });
  });

  // VALIDAR Y REGISTRAR USUARIO

  formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    const nombre = document
      .getElementById("nombre")
      .value.trim()
      .replace(/\s+/g, " ");

    const correo = document
      .getElementById("correoRegistro")
      .value.trim()
      .toLowerCase();

    const contrasena = document.getElementById("contrasenaRegistro").value;

    const confirmar = document.getElementById("confirmarContrasena").value;

    // VALIDAR NOMBRE Y APELLIDO

    const patronNombre = /^[\p{L}]+(?:['’-][\p{L}]+)*$/u;
    const palabras = nombre.split(" ");

    if (palabras.length < 2) {
      mostrarMensaje("Debes ingresar tu nombre y tu apellido.", false);
      return;
    }

    if (palabras.length > 2) {
      mostrarMensaje("Ingresa solamente un nombre y un apellido.", false);
      return;
    }

    if (
      nombre.length < 5 ||
      nombre.length > 30 ||
      !palabras.every((p) => p.length >= 2 && patronNombre.test(p))
    ) {
      mostrarMensaje(
        "El nombre y apellido deben contener solo letras y tener entre 5 y 30 caracteres.",
        false,
      );
      return;
    }

    const patronCorreo = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

    if (correo.length > 150 || !patronCorreo.test(correo)) {
      mostrarMensaje("Ingresa un correo electrónico válido.", false);
      return;
    }

    const encoder = new TextEncoder();

    const contrasenaValida =
      contrasena.length >= 8 &&
      encoder.encode(contrasena).length <= 72 &&
      /[A-Z]/.test(contrasena) &&
      /[a-z]/.test(contrasena) &&
      /[0-9]/.test(contrasena) &&
      /[^A-Za-z0-9]/.test(contrasena);

    if (!contrasenaValida) {
      mostrarMensaje(
        "La contraseña necesita 8 caracteres, mayúscula, minúscula, número y símbolo.",
        false,
      );
      return;
    }

    if (contrasena !== confirmar) {
      mostrarMensaje("Las contraseñas no coinciden.", false);
      return;
    }

    // ENVIAR DATOS AL BACKEND

    botonEnviar.disabled = true;
    mostrarMensaje("Registrando usuario...", true);

    try {
      const respuesta = await fetch("/api/usuarios/registro", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nombre,
          correo,
          contrasena,
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        if (respuesta.status === 409) {
          mostrarMensaje("Este correo electrónico ya está registrado.", false);

          const enlace = document.createElement("a");
          enlace.href = "index.html";
          enlace.textContent = " Inicia sesión aquí.";
          enlace.style.color = "#2563eb";
          enlace.style.fontWeight = "600";
          enlace.style.textDecoration = "underline";

          mensaje.appendChild(enlace);
          return;
        }

        mostrarMensaje(
          datos.mensaje || "No se pudo registrar el usuario.",
          false,
        );
        return;
      }

      mostrarMensaje(
        "¡Cuenta creada correctamente! Redirigiendo al inicio de sesión...",
        true,
      );

      formulario.reset();

      // Redirigir después de 2 segundos
      setTimeout(() => {
        window.location.replace("index.html");
      }, 2000);
    } catch (error) {
      mostrarMensaje("No fue posible conectar con el servidor.", false);
      console.error("Error de conexión:", error.message);
    } finally {
      botonEnviar.disabled = false;
    }
  });

  function mostrarMensaje(texto, correcto) {
    mensaje.textContent = texto;
    mensaje.style.color = correcto ? "#16a34a" : "#dc2626";
  }
});
