document.addEventListener("DOMContentLoaded", () => {
  // =====================================
  // ACTIVAR ICONOS LUCIDE
  // =====================================

  if (window.lucide) {
    lucide.createIcons();
  } else {
    console.warn("No se pudo cargar la librería Lucide.");
  }

  // =====================================
  // ELEMENTOS DEL LOGIN
  // =====================================

  const formulario = document.getElementById("loginForm");
  const mensaje = document.getElementById("mensaje");

  const contrasena = document.getElementById("contrasena");
  const togglePassword = document.getElementById("togglePassword");

  // =====================================
  // MOSTRAR / OCULTAR CONTRASEÑA
  // =====================================

  if (togglePassword && contrasena) {
    togglePassword.addEventListener("click", () => {
      const visible = contrasena.type === "password";

      contrasena.type = visible ? "text" : "password";

      togglePassword.setAttribute(
        "aria-label",
        visible ? "Ocultar contraseña" : "Mostrar contraseña",
      );

      togglePassword.setAttribute("aria-pressed", String(visible));

      togglePassword.innerHTML = visible
        ? '<i data-lucide="eye-off"></i>'
        : '<i data-lucide="eye"></i>';

      if (window.lucide) {
        lucide.createIcons();
      }
    });
  }

  // =====================================
  // LOGIN REAL CON POSTGRESQL
  // =====================================

  formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    const correo = document.getElementById("correo").value.trim().toLowerCase();

    const clave = contrasena.value;

    const botonEnviar = formulario.querySelector('button[type="submit"]');

    // Validar campos obligatorios
    if (!correo || !clave) {
      mostrarMensaje("Completa todos los campos.", false);
      return;
    }

    botonEnviar.disabled = true;
    mostrarMensaje("Verificando credenciales...", true);

    try {
      const respuesta = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          correo: correo,
          contrasena: clave,
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        mostrarMensaje(datos.mensaje || "No se pudo iniciar sesión.", false);
        return;
      }

      mostrarMensaje("Inicio de sesión exitoso.", true);

      // Entrar inmediatamente después de que el servidor
      // confirme que la sesión fue creada correctamente.
      window.location.replace("dashboard/index.html");
    } catch (error) {
      console.error("Error de inicio de sesión:", error.message);

      mostrarMensaje("No fue posible conectar con el servidor.", false);
    } finally {
      botonEnviar.disabled = false;
    }
  });

  // =====================================
  // MOSTRAR MENSAJES
  // =====================================

  function mostrarMensaje(texto, correcto) {
    mensaje.textContent = texto;
    mensaje.style.color = correcto ? "#16a34a" : "#dc2626";
  }
});
