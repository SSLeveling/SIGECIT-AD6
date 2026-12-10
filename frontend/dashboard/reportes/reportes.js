document.addEventListener("DOMContentLoaded", async () => {
  const $ = (id) => document.getElementById(id);

  const dashboard = $("dashboard");
  const cargando = $("cargando");
  const mensaje = $("mensajeReportes");

  let reporteActual = null;
  let graficos = [];
  let consultaNumero = 0;

  const etiquetasCitas = {
    pendiente: "Pendiente",
    completada: "Completada",
    cancelada: "Cancelada",
    no_asistio: "No asistió",
  };

  const etiquetasTurnos = {
    esperando: "Esperando",
    en_atencion: "En atención",
    atendido: "Atendido",
    cancelado: "Cancelado",
  };

  function iconos() {
    if (window.lucide) window.lucide.createIcons();
  }

  function notificar(texto, exito = false) {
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

  function textoError(texto = "") {
    mensaje.textContent = texto;
    mensaje.style.color = "#dc2626";
  }

  function destruirGraficos() {
    graficos.forEach((grafico) => grafico.destroy());
    graficos = [];
  }

  function obtenerFiltros() {
    return {
      desde: $("fechaDesde").value,
      hasta: $("fechaHasta").value,
      estado: $("estadoCitaReporte").value,
      empleado: $("empleadoReporte").value,
    };
  }

  function construirURL() {
    const parametros = new URLSearchParams();
    const filtros = obtenerFiltros();

    Object.entries(filtros).forEach(([clave, valor]) => {
      if (valor) parametros.set(clave, valor);
    });

    const query = parametros.toString();
    return `/api/reportes${query ? `?${query}` : ""}`;
  }

  function actualizarEmpleados(empleados) {
    const select = $("empleadoReporte");
    const seleccionado = select.value;

    select.replaceChildren();

    const todos = document.createElement("option");
    todos.value = "";
    todos.textContent = "Todos los empleados";
    select.appendChild(todos);

    empleados.forEach((empleado) => {
      const opcion = document.createElement("option");
      opcion.value = String(empleado.id_usuario);
      opcion.textContent = empleado.nombre;
      select.appendChild(opcion);
    });

    if ([...select.options].some((opcion) => opcion.value === seleccionado)) {
      select.value = seleccionado;
    }
  }

  function serieEstados(registros, estados) {
    return Object.keys(estados).map((estado) => {
      const registro = registros.find((item) => item.estado === estado);
      return Number(registro?.total || 0);
    });
  }

  function crearGrafico(id, configuracion) {
    const grafico = new Chart($(id), configuracion);
    graficos.push(grafico);
  }

  function actualizarVacio(id, datos) {
    $(id).hidden = datos.some((valor) => Number(valor) > 0);
  }

  function mostrarGraficos(reporte) {
    if (!window.Chart) {
      throw new Error("No se pudo cargar la librería de gráficos.");
    }

    destruirGraficos();

    const opcionesBase = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            font: { family: "Inter", size: 11 },
          },
        },
      },
    };

    const meses = reporte.citas_por_mes || [];
    const citasMes = meses.map((item) => Number(item.total));

    actualizarVacio("vacioCitasMes", citasMes);

    crearGrafico("graficoCitasMes", {
      type: "bar",
      data: {
        labels: meses.map((item) => item.mes),
        datasets: [
          {
            label: "Citas",
            data: citasMes,
            backgroundColor: "#3b82f6",
            borderRadius: 6,
            maxBarThickness: 46,
          },
        ],
      },
      options: {
        ...opcionesBase,
        plugins: { legend: { display: false } },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 },
          },
        },
      },
    });

    const citasEstado = serieEstados(
      reporte.citas_por_estado || [],
      etiquetasCitas,
    );

    actualizarVacio("vacioEstadosCita", citasEstado);

    crearGrafico("graficoEstadosCita", {
      type: "doughnut",
      data: {
        labels: Object.values(etiquetasCitas),
        datasets: [
          {
            data: citasEstado,
            backgroundColor: ["#f59e0b", "#16a34a", "#ef4444", "#64748b"],
            borderWidth: 2,
          },
        ],
      },
      options: {
        ...opcionesBase,
        cutout: "64%",
      },
    });

    const turnosEstado = serieEstados(
      reporte.turnos_por_estado || [],
      etiquetasTurnos,
    );

    actualizarVacio("vacioEstadosTurno", turnosEstado);

    crearGrafico("graficoEstadosTurno", {
      type: "bar",
      data: {
        labels: Object.values(etiquetasTurnos),
        datasets: [
          {
            label: "Turnos",
            data: turnosEstado,
            backgroundColor: ["#f59e0b", "#3b82f6", "#16a34a", "#ef4444"],
            borderRadius: 6,
          },
        ],
      },
      options: {
        ...opcionesBase,
        plugins: { legend: { display: false } },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 },
          },
        },
      },
    });

    const empleados = reporte.desempeno_empleados || [];
    const atenciones = empleados.map((item) => Number(item.atendidos));

    actualizarVacio("vacioDesempeno", atenciones);

    crearGrafico("graficoDesempeno", {
      type: "bar",
      data: {
        labels: empleados.map((item) => item.empleado),
        datasets: [
          {
            label: "Atendidos",
            data: atenciones,
            backgroundColor: "#2563eb",
            borderRadius: 6,
          },
        ],
      },
      options: {
        ...opcionesBase,
        indexAxis: "y",
        plugins: { legend: { display: false } },
        scales: {
          x: {
            beginAtZero: true,
            ticks: { precision: 0 },
          },
        },
      },
    });
  }

  function mostrarDesempeno(registros) {
    const tabla = $("tablaDesempeno");
    tabla.replaceChildren();

    if (!registros.length) {
      const fila = document.createElement("tr");
      const celda = document.createElement("td");
      celda.colSpan = 4;
      celda.className = "reporte-vacio";
      celda.textContent = "No se encontraron empleados.";
      fila.appendChild(celda);
      tabla.appendChild(fila);
      return;
    }

    registros.forEach((registro) => {
      const fila = document.createElement("tr");
      const turnos = Number(registro.turnos);
      const atendidos = Number(registro.atendidos);
      const porcentaje = turnos
        ? ((atendidos / turnos) * 100).toFixed(1)
        : "0.0";

      [
        registro.empleado,
        String(turnos),
        String(atendidos),
        `${porcentaje}%`,
      ].forEach((valor, indice) => {
        const celda = document.createElement("td");
        celda.textContent = valor;

        if (indice === 3) {
          celda.className = "reporte-porcentaje";
        }

        fila.appendChild(celda);
      });

      tabla.appendChild(fila);
    });
  }

  function mostrarPeriodo(filtros) {
    const partes = [];

    if (filtros.desde) partes.push(`Desde: ${filtros.desde}`);
    if (filtros.hasta) partes.push(`Hasta: ${filtros.hasta}`);

    if (filtros.estado) {
      partes.push(`Citas: ${etiquetasCitas[filtros.estado] || filtros.estado}`);
    }

    if (filtros.empleado) {
      const select = $("empleadoReporte");
      partes.push(
        `Responsable: ${select.selectedOptions[0]?.textContent || filtros.empleado}`,
      );
    }

    $("periodoAplicado").textContent = partes.length
      ? partes.join(" · ")
      : "Todos los registros disponibles";
  }

  async function cargarReporte(mostrarAviso = false) {
    const filtros = obtenerFiltros();
    const hoy = fechaHoyEcuador();

    if (
      (filtros.desde && filtros.desde > hoy) ||
      (filtros.hasta && filtros.hasta > hoy)
    ) {
      textoError("No puedes seleccionar fechas posteriores a hoy.");
      return;
    }

    if (filtros.desde && filtros.hasta && filtros.desde > filtros.hasta) {
      textoError("La fecha inicial no puede ser posterior a la final.");
      return;
    }

    const consultaActual = ++consultaNumero;

    $("generarReporte").disabled = true;
    $("exportarExcel").disabled = true;
    $("exportarPDF").disabled = true;
    textoError("");

    try {
      const respuesta = await fetch(construirURL(), {
        credentials: "same-origin",
        cache: "no-store",
      });

      const datos = await respuesta.json();

      if (respuesta.status === 401) {
        window.top.location.replace("/index.html");
        return;
      }

      if (!respuesta.ok) {
        throw new Error(datos.mensaje || "No se pudo generar el informe.");
      }

      if (consultaActual !== consultaNumero) return;

      const reporte = datos.reporte;
      actualizarEmpleados(reporte.empleados || []);
      llenarEmpleadosDetalle(reporte.empleados || []);

      mostrarGraficos(reporte);
      mostrarDesempeno(reporte.desempeno_empleados || []);
      mostrarPeriodo(reporte.filtros);

      reporteActual = reporte;

      if (mostrarAviso) {
        notificar("Informe generado correctamente.", true);
      }

      $("exportarExcel").disabled = false;
      $("exportarPDF").disabled = false;
    } catch (error) {
      console.error("Error al consultar reportes:", error);
      textoError(error.message);
      if (mostrarAviso) {
        notificar(error.message, false);
      }
    } finally {
      if (consultaActual === consultaNumero) {
        $("generarReporte").disabled = false;
      }
    }
  }

  $("formularioFiltros").addEventListener("submit", async (event) => {
    event.preventDefault();
    await cargarReporte(true);
  });

  $("limpiarFiltros").addEventListener("click", async () => {
    // Restaurar los filtros originales.
    $("formularioFiltros").reset();

    // Limpiar posibles errores.
    textoError("");

    // Cargar nuevamente el informe general.
    // false evita mostrar la notificación.
    await cargarReporte(false);
  });

  function nombreArchivo(extension) {
    const fecha = new Date().toISOString().slice(0, 10);
    return `SIGECIT_Reporte_${fecha}.${extension}`;
  }

  $("exportarExcel").addEventListener("click", () => {
    if (!reporteActual) return;

    if (!window.XLSX) {
      notificar("No se pudo cargar la librería de Excel.");
      return;
    }

    const libro = XLSX.utils.book_new();

    const hojas = [
      ["Citas por mes", reporteActual.citas_por_mes],
      ["Estados citas", reporteActual.citas_por_estado],
      ["Estados turnos", reporteActual.turnos_por_estado],
      ["Desempeno", reporteActual.desempeno_empleados],
    ];

    hojas.forEach(([nombre, filas]) => {
      const datos = filas.length ? filas : [{ informacion: "Sin registros" }];
      const hoja = XLSX.utils.json_to_sheet(datos);
      XLSX.utils.book_append_sheet(libro, hoja, nombre);
    });

    const filtros = reporteActual.filtros || {};
    const hojaFiltros = XLSX.utils.json_to_sheet([
      {
        desde: filtros.desde || "Todas",
        hasta: filtros.hasta || "Todas",
        empleado: filtros.idEmpleado || "Todos",
        estado: filtros.estado || "Todos",
      },
    ]);

    XLSX.utils.book_append_sheet(libro, hojaFiltros, "Filtros");
    XLSX.writeFile(libro, nombreArchivo("xlsx"));
  });

  $("exportarPDF").addEventListener("click", () => {
    if (!reporteActual) return;

    try {
      const estadosCita = {
        pendiente: "Pendiente",
        completada: "Completada",
        cancelada: "Cancelada",
        no_asistio: "No asistió",
      };

      const estadosTurno = {
        esperando: "Esperando",
        en_atencion: "En atención",
        atendido: "Atendido",
        cancelado: "Cancelado",
      };

      const filtros = {
        ...reporteActual.filtros,
        responsable:
          $("empleadoReporte").selectedOptions[0]?.textContent || "Todos",
      };

      const secciones = [
        {
          titulo: "Citas programadas por mes",
          columnas: ["Mes", "Cantidad"],
          filas: reporteActual.citas_por_mes.map((r) => [
            r.mes,
            String(r.total),
          ]),
        },
        {
          titulo: "Citas por estado",
          columnas: ["Estado", "Cantidad"],
          filas: reporteActual.citas_por_estado.map((r) => [
            estadosCita[r.estado] || r.estado,
            String(r.total),
          ]),
        },
        {
          titulo: "Turnos por estado",
          columnas: ["Estado", "Cantidad"],
          filas: reporteActual.turnos_por_estado.map((r) => [
            estadosTurno[r.estado] || r.estado,
            String(r.total),
          ]),
        },
        {
          titulo: "Atenciones por empleado",
          columnas: ["Empleado", "Turnos", "Atendidos", "Porcentaje"],
          filas: reporteActual.desempeno_empleados.map((r) => {
            const total = Number(r.turnos);
            const atendidos = Number(r.atendidos);

            return [
              r.empleado,
              String(total),
              String(atendidos),
              total ? `${((atendidos / total) * 100).toFixed(1)}%` : "0.0%",
            ];
          }),
        },
      ];

      const totalCitas = reporteActual.citas_por_estado.reduce(
        (suma, item) => suma + Number(item.total),
        0,
      );

      const pdf = crearDocumentoPDF(
        "Informe general de gestión",
        ["Indicador", "Resultado"],
        [
          ["Citas del período", String(totalCitas)],
          [
            "Turnos atendidos",
            String(
              reporteActual.turnos_por_estado.find(
                (r) => r.estado === "atendido",
              )?.total || 0,
            ),
          ],
        ],
        filtros,
        totalCitas,
      );

      let y = pdf.lastAutoTable.finalY + 13;

      secciones.forEach((seccion) => {
        const altoPagina = pdf.internal.pageSize.getHeight();

        if (y > altoPagina - 45) {
          pdf.addPage();
          y = 20;
        }

        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(12);
        pdf.setTextColor(21, 59, 121);
        pdf.text(seccion.titulo, 15, y);

        pdf.autoTable({
          startY: y + 5,
          head: [seccion.columnas],
          body: seccion.filas.length
            ? seccion.filas
            : [
                seccion.columnas.map((_, i) =>
                  i === 0 ? "Sin registros" : "",
                ),
              ],
          margin: { left: 15, right: 15, bottom: 19 },
          theme: "grid",
          styles: {
            fontSize: 9,
            cellPadding: 3,
            lineColor: [226, 232, 240],
            lineWidth: 0.15,
            overflow: "linebreak",
          },
          headStyles: {
            fillColor: [37, 99, 235],
            textColor: [255, 255, 255],
          },
          alternateRowStyles: {
            fillColor: [248, 250, 252],
          },
        });

        y = pdf.lastAutoTable.finalY + 14;
      });

      // Actualizar numeración después de generar todas las secciones.
      const paginas = pdf.internal.getNumberOfPages();

      for (let i = 1; i <= paginas; i++) {
        pdf.setPage(i);

        const ancho = pdf.internal.pageSize.getWidth();
        const alto = pdf.internal.pageSize.getHeight();

        pdf.setFillColor(255, 255, 255);
        pdf.rect(ancho - 44, alto - 15, 33, 11, "F");

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.setTextColor(100, 116, 139);

        pdf.text(`Página ${i} de ${paginas}`, ancho - 15, alto - 9, {
          align: "right",
        });
      }

      pdf.save(nombreArchivo("pdf"));
      notificar("Informe general exportado correctamente.", true);
    } catch (error) {
      console.error("Error al exportar PDF:", error);
      notificar("No fue posible generar el PDF.", false);
    }
  });

  ["fechaDesde", "fechaHasta", "estadoCitaReporte", "empleadoReporte"].forEach(
    (id) => {
      $(id).addEventListener("change", () => {
        $("exportarExcel").disabled = true;
        $("exportarPDF").disabled = true;
        $("periodoAplicado").textContent =
          "Filtros modificados. Genera nuevamente el informe.";
      });
    },
  );

  // =========================================
  // INFORMES INDIVIDUALES
  // =========================================

  let detalleActual = null;

  const configuracionDetalle = {
    clientes: {
      titulo: "Clientes",
      columnas: [
        ["id", "ID"],
        ["nombre", "Nombre"],
        ["apellido", "Apellido"],
        ["cedula", "Cédula"],
        ["correo", "Correo"],
        ["telefono", "Teléfono"],
        ["estado", "Estado"],
        ["fecha_registro", "Registro"],
      ],
      estados: ["activo", "inactivo"],
    },
    citas: {
      titulo: "Citas",
      columnas: [
        ["id", "ID"],
        ["cliente", "Cliente"],
        ["responsable", "Responsable"],
        ["fecha", "Fecha"],
        ["hora", "Hora"],
        ["motivo", "Motivo"],
        ["estado", "Estado"],
      ],
      estados: ["pendiente", "completada", "cancelada", "no_asistio"],
    },
    turnos: {
      titulo: "Turnos",
      columnas: [
        ["id", "ID"],
        ["numero_turno", "Número"],
        ["fecha_turno", "Fecha"],
        ["cliente", "Cliente"],
        ["responsable", "Responsable"],
        ["estado", "Estado"],
        ["hora_inicio", "Inicio"],
        ["hora_fin", "Fin"],
      ],
      estados: ["esperando", "en_atencion", "atendido", "cancelado"],
    },
    usuarios: {
      titulo: "Usuarios",
      columnas: [
        ["id", "ID"],
        ["nombre", "Nombre"],
        ["correo", "Correo"],
        ["rol", "Rol"],
        ["estado", "Estado"],
        ["fecha_registro", "Registro"],
      ],
      estados: ["activo", "inactivo"],
    },
  };

  const etiquetasEstadoDetalle = {
    activo: "Activo",
    inactivo: "Inactivo",
    pendiente: "Pendiente",
    completada: "Completada",
    cancelada: "Cancelada",
    no_asistio: "No asistió",
    esperando: "Esperando",
    en_atencion: "En atención",
    atendido: "Atendido",
    cancelado: "Cancelado",
  };

  function fechaTexto(valor) {
    if (!valor) return "No disponible";

    // Fechas DATE devueltas como ISO:
    // tomamos los primeros 10 caracteres para evitar
    // que el huso horario cambie el día mostrado.
    const texto = String(valor);

    if (/^\d{4}-\d{2}-\d{2}/.test(texto)) {
      const fecha = texto.slice(0, 10).split("-");
      return `${fecha[2]}/${fecha[1]}/${fecha[0]}`;
    }

    return texto;
  }

  function valorDetalle(registro, campo) {
    const valor = registro[campo];

    if (valor === null || valor === undefined || valor === "") {
      return "—";
    }

    if (["fecha", "fecha_turno", "fecha_registro"].includes(campo)) {
      return fechaTexto(valor);
    }

    if (["hora", "hora_inicio", "hora_fin"].includes(campo)) {
      if (typeof valor === "string" && /^\d{2}:\d{2}/.test(valor)) {
        return valor.slice(0, 5);
      }

      return String(valor);
    }

    if (campo === "estado") {
      return etiquetasEstadoDetalle[valor] || String(valor);
    }

    return String(valor);
  }

  function configurarTipoDetalle() {
    const tipo = $("tipoDetalle").value;
    const configuracion = configuracionDetalle[tipo];

    const selectEstado = $("estadoDetalle");
    selectEstado.replaceChildren();

    const todos = new Option("Todos los estados", "");
    selectEstado.add(todos);

    configuracion.estados.forEach((estado) => {
      selectEstado.add(new Option(etiquetasEstadoDetalle[estado], estado));
    });

    $("campoEmpleadoDetalle").hidden = ![
      "citas",
      "turnos",
      "usuarios",
    ].includes(tipo);

    $("tituloDetalle").textContent = `Informe de ${configuracion.titulo}`;

    detalleActual = null;
    $("descargarDetallePDF").disabled = true;
    $("totalDetalle").textContent =
      "Selecciona los filtros y consulta los registros.";
    $("cabeceraDetalle").replaceChildren();
    $("cuerpoDetalle").replaceChildren();
    $("mensajeDetalle").textContent = "";
  }

  function llenarEmpleadosDetalle(empleados) {
    const select = $("empleadoDetalle");
    const valorAnterior = select.value;

    select.replaceChildren(new Option("Todos los empleados", ""));

    empleados.forEach((empleado) => {
      select.add(new Option(empleado.nombre, String(empleado.id_usuario)));
    });

    if ([...select.options].some((o) => o.value === valorAnterior)) {
      select.value = valorAnterior;
    }
  }

  function mostrarTablaDetalle(reporte) {
    const columnas = configuracionDetalle[reporte.tipo].columnas;

    const encabezado = $("cabeceraDetalle");
    const cuerpo = $("cuerpoDetalle");

    encabezado.replaceChildren();
    cuerpo.replaceChildren();

    const filaCabecera = document.createElement("tr");

    columnas.forEach(([, titulo]) => {
      const th = document.createElement("th");
      th.textContent = titulo;
      filaCabecera.appendChild(th);
    });

    encabezado.appendChild(filaCabecera);

    if (!reporte.registros.length) {
      const fila = document.createElement("tr");
      const celda = document.createElement("td");

      celda.colSpan = columnas.length;
      celda.className = "reporte-vacio";
      celda.textContent = "No se encontraron registros.";

      fila.appendChild(celda);
      cuerpo.appendChild(fila);
    }

    reporte.registros.forEach((registro) => {
      const fila = document.createElement("tr");

      columnas.forEach(([campo]) => {
        const celda = document.createElement("td");
        celda.textContent = valorDetalle(registro, campo);
        fila.appendChild(celda);
      });

      cuerpo.appendChild(fila);
    });

    $("totalDetalle").textContent = `${reporte.total} registro(s) encontrados.`;
  }

  function filtrosDetalle() {
    return {
      tipo: $("tipoDetalle").value,
      desde: $("desdeDetalle").value,
      hasta: $("hastaDetalle").value,
      estado: $("estadoDetalle").value,
      empleado: $("campoEmpleadoDetalle").hidden
        ? ""
        : $("empleadoDetalle").value,
    };
  }

  async function cargarDetalle() {
    const filtros = filtrosDetalle();
    const hoy = fechaHoyEcuador();

    if (
      (filtros.desde && filtros.desde > hoy) ||
      (filtros.hasta && filtros.hasta > hoy)
    ) {
      $("mensajeDetalle").textContent =
        "No puedes seleccionar fechas posteriores a hoy.";
      return;
    }

    if (filtros.desde && filtros.hasta && filtros.desde > filtros.hasta) {
      $("mensajeDetalle").textContent =
        "La fecha inicial no puede superar la final.";
      return;
    }

    const parametros = new URLSearchParams();

    Object.entries(filtros).forEach(([clave, valor]) => {
      if (valor) parametros.set(clave, valor);
    });

    const boton = $("consultarDetalle");
    boton.disabled = true;
    $("descargarDetallePDF").disabled = true;
    $("mensajeDetalle").textContent = "";
    detalleActual = null;

    try {
      const respuesta = await fetch(`/api/reportes/detalle?${parametros}`, {
        credentials: "same-origin",
        cache: "no-store",
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(datos.mensaje || "No se pudo consultar el informe.");
      }

      detalleActual = datos.reporte;
      mostrarTablaDetalle(detalleActual);

      $("descargarDetallePDF").disabled = false;
      notificar("Informe detallado generado correctamente.", true);
    } catch (error) {
      $("mensajeDetalle").textContent = error.message;
      notificar(error.message, false);
    } finally {
      boton.disabled = false;
    }
  }

  $("tipoDetalle").addEventListener("change", configurarTipoDetalle);

  $("limpiarFiltrosDetalle").addEventListener("click", () => {
    // Restablecer todos los campos del informe individual.
    $("formularioDetalle").reset();

    // Restaurar estados y controles del tipo de informe inicial.
    configurarTipoDetalle();

    // Eliminar el informe anterior.
    detalleActual = null;

    $("descargarDetallePDF").disabled = true;
    $("mensajeDetalle").textContent = "";

    $("totalDetalle").textContent =
      "Selecciona los filtros y consulta los registros.";

    $("cabeceraDetalle").replaceChildren();
    $("cuerpoDetalle").replaceChildren();

    // No genera informe ni muestra notificaciones.
  });

  $("formularioDetalle").addEventListener("submit", (event) => {
    event.preventDefault();
    cargarDetalle();
  });

  ["desdeDetalle", "hastaDetalle", "estadoDetalle", "empleadoDetalle"].forEach(
    (id) => {
      $(id).addEventListener("change", () => {
        detalleActual = null;
        $("descargarDetallePDF").disabled = true;
        $("totalDetalle").textContent =
          "Filtros modificados. Consulta nuevamente el informe.";
      });
    },
  );

  configurarTipoDetalle();

  // =========================================
  // GENERADOR DE PDF CON DISEÑO SIGECIT
  // =========================================

  function crearDocumentoPDF(titulo, columnas, filas, filtros, total) {
    if (!window.jspdf?.jsPDF) {
      throw new Error("No se cargó la librería de PDF.");
    }

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({
      orientation: columnas.length > 6 ? "landscape" : "portrait",
      unit: "mm",
      format: "a4",
    });

    if (typeof pdf.autoTable !== "function") {
      throw new Error("No se cargó la librería de tablas PDF.");
    }

    const ancho = pdf.internal.pageSize.getWidth();
    const azul = [21, 59, 121];
    const azulClaro = [37, 99, 235];

    // Encabezado institucional
    pdf.setFillColor(...azul);
    pdf.rect(0, 0, ancho, 37, "F");

    pdf.setTextColor(255, 255, 255);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(21);
    pdf.text("SIGECIT", 15, 17);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.text("Sistema de Gestión de Citas", 15, 25);

    pdf.setTextColor(...azul);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(17);
    pdf.text(titulo, 15, 49);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(100, 116, 139);

    const generado = new Intl.DateTimeFormat("es-EC", {
      timeZone: "America/Guayaquil",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date());

    pdf.text(`Generado: ${generado}`, 15, 57);

    const resumenFiltros = [
      `Desde: ${filtros.desde || "Sin límite"}`,
      `Hasta: ${filtros.hasta || "Sin límite"}`,
      `Estado: ${etiquetasEstadoDetalle[filtros.estado] || filtros.estado || "Todos"}`,
      `Responsable: ${filtros.responsable || "Todos"}`,
    ];

    pdf.setFontSize(9);
    pdf.setTextColor(51, 65, 85);

    let yFiltro = 66;

    resumenFiltros.forEach((texto) => {
      pdf.text(texto, 15, yFiltro);
      yFiltro += 6;
    });

    pdf.setFillColor(239, 246, 255);
    pdf.roundedRect(15, 91, ancho - 30, 12, 3, 3, "F");

    pdf.setTextColor(...azul);
    pdf.setFont("helvetica", "bold");
    pdf.text(`Total de registros: ${total}`, 19, 99);

    const cuerpo = filas.length
      ? filas
      : [
          columnas.map((_, i) =>
            i === 0 ? "Sin registros para los filtros seleccionados" : "",
          ),
        ];

    pdf.autoTable({
      startY: 110,
      head: [columnas],
      body: cuerpo,
      margin: { left: 12, right: 12, top: 15, bottom: 19 },
      theme: "grid",
      styles: {
        font: "helvetica",
        fontSize: 8,
        cellPadding: 3,
        overflow: "linebreak",
        lineColor: [226, 232, 240],
        lineWidth: 0.15,
        textColor: [51, 65, 85],
        valign: "middle",
      },
      headStyles: {
        fillColor: azulClaro,
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      didDrawPage: () => {
        // El pie se imprime al finalizar todas las páginas.
      },
    });

    const paginas = pdf.internal.getNumberOfPages();

    for (let pagina = 1; pagina <= paginas; pagina++) {
      pdf.setPage(pagina);

      const alto = pdf.internal.pageSize.getHeight();

      pdf.setDrawColor(226, 232, 240);
      pdf.line(15, alto - 15, ancho - 15, alto - 15);

      pdf.setTextColor(100, 116, 139);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);

      pdf.text(
        "SIGECIT · SSLeveling Team · Informe administrativo",
        15,
        alto - 9,
      );

      pdf.text(`Página ${pagina} de ${paginas}`, ancho - 15, alto - 9, {
        align: "right",
      });
    }

    return pdf;
  }

  $("descargarDetallePDF").addEventListener("click", () => {
    if (!detalleActual) return;

    try {
      const reporte = detalleActual;
      const configuracion = configuracionDetalle[reporte.tipo];

      const columnas = configuracion.columnas.map(([, nombre]) => nombre);

      const filas = reporte.registros.map((registro) =>
        configuracion.columnas.map(([campo]) => valorDetalle(registro, campo)),
      );

      const select = $("empleadoDetalle");
      const responsable = reporte.filtros.empleado
        ? select.selectedOptions[0]?.textContent || "Seleccionado"
        : "Todos";

      const pdf = crearDocumentoPDF(
        `Informe de ${configuracion.titulo}`,
        columnas,
        filas,
        { ...reporte.filtros, responsable },
        reporte.total,
      );

      pdf.save(
        `SIGECIT_${reporte.tipo}_${new Date().toISOString().slice(0, 10)}.pdf`,
      );

      notificar("PDF exportado correctamente.", true);
    } catch (error) {
      console.error(error);
      notificar(error.message, false);
    }
  });

  function fechaHoyEcuador() {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Guayaquil",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  }

  function configurarLimitesFechas() {
    const hoy = fechaHoyEcuador();

    ["fechaDesde", "fechaHasta", "desdeDetalle", "hastaDetalle"].forEach(
      (id) => {
        const campo = $(id);
        campo.max = hoy;
      },
    );
  }

  configurarLimitesFechas();

  function animarEntrada() {
    const contenido = document.querySelector(".reportes-main");

    if (!contenido) return;

    contenido.style.animation = "none";
    void contenido.offsetWidth;
    contenido.style.animation = "entradaReportes 0.45s ease-out both";
  }

  window.addEventListener("message", async (event) => {
    if (event.origin !== window.location.origin) return;
    if (event.source !== window.parent) return;
    if (event.data?.tipo !== "ACTUALIZAR_REPORTES") return;

    animarEntrada();
    await cargarReporte();
  });

  function activarAlturaAutomatica() {
    if (window.parent === window) return;

    let ultimaAltura = 0;

    const actualizar = () => {
      if (dashboard.hidden) return;

      const contenido = document.querySelector(".reportes-main");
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
          modulo: "reportes",
          altura,
        },
        window.location.origin,
      );
    };

    new ResizeObserver(actualizar).observe(
      document.querySelector(".reportes-main"),
    );

    requestAnimationFrame(actualizar);
    window.addEventListener("load", actualizar);
  }

  activarAlturaAutomatica();

  try {
    const sesionRespuesta = await fetch("/api/auth/mi-sesion", {
      credentials: "same-origin",
      cache: "no-store",
    });

    const sesion = await sesionRespuesta.json();

    if (!sesionRespuesta.ok || sesion.usuario?.rol !== "administrador") {
      window.top.location.replace("/dashboard/index.html#inicio");
      return;
    }

    await cargarReporte();

    dashboard.hidden = false;
    cargando.hidden = true;

    iconos();
  } catch (error) {
    console.error("No se pudo inicializar Reportes:", error);
    dashboard.hidden = false;
    cargando.hidden = true;
    textoError("No fue posible cargar el módulo de Reportes.");
  }
});
