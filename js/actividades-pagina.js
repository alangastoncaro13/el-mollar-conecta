// Arma actividades.html: vistas, filtros, calendario, formulario y detalle.
//
// Las vistas comparten una sola página: #calendario, #proponer, #editar/id,
// #actividad/id, #mis-actividades y #condiciones.

const filtrosActividades = document.getElementById("filtros-actividades");
const formularioActividad = document.getElementById("formulario-actividad");
const detalleActividad = document.getElementById("detalle-actividad");
const resultados = document.getElementById("resultados-actividades");
const TITULOS_ACTIVIDADES = {
  lista: "Actividades y experiencias",
  calendario: "Calendario de actividades",
  proponer: "Proponer una actividad",
  editar: "Editar actividad",
  actividad: "Detalle de la actividad",
  "mis-actividades": "Mis actividades",
  condiciones: "Condiciones para participar",
};
const mesActual = ahoraEnSalta().slice(0, 7);
let vistaListado = "lista";
let mesVisible = mesActual;
let diaElegido = "";
let idAbierto = null;
let idEnEdicion = "";
let imagenElegida = null;
let fotosAnteriores = [];
let actividadAbierta = null;

document.querySelectorAll("[data-icono]").forEach((lugar) => { lugar.innerHTML = Icono(lugar.dataset.icono); });
mostrar("campos-actividad", CamposActividad());
mostrar("categorias-actividades", [{ id: "", nombre: "Todas", icono: "layout-grid" }, ...CATEGORIAS_ACTIVIDADES]
  .map(({ id, nombre, icono }) => `<label><input type="radio" name="categoria" value="${id}"${id ? "" : " checked"}><span>${Icono(icono)}${texto(nombre)}</span></label>`).join(""));
const conNombre = (objeto) => Object.entries(objeto).map(([id, { nombre }]) => [id, nombre]);
mostrar("filtro-modalidad", opciones([["", "Todas"], ...conNombre(MODALIDADES)]));
mostrar("filtro-estado", `${opciones([["", "Vigentes"]])}
  <optgroup label="Actividades">${opciones(conNombre(ESTADOS_ACTIVIDAD))}</optgroup>
  <optgroup label="Grupos de interés">${opciones(conNombre(ESTADOS_GRUPO))}</optgroup>`);

// actividades.html?categoria=voluntariado o ?emprendimiento=id abren el
// listado filtrado.
const parametros = new URLSearchParams(location.search);
if (categoriaActividad(parametros.get("categoria"))) filtrosActividades.elements.categoria.value = parametros.get("categoria");
let emprendimientoElegido;
const directorioListo = Directorio.cargar().then(() => { emprendimientoElegido = buscarEmprendimiento(parametros.get("emprendimiento")); });

// Listado y calendario

const BOTON_QUITAR_FILTROS = '<button class="boton boton--secundario" type="button" data-limpiar-actividades>Quitar filtros</button>';

function dibujarCalendario(actividades) {
  const dias = diasDelMes(actividades, mesVisible);
  const conActividades = dias.filter((dia) => dia.actividades.length);
  if (!conActividades.some(({ fecha }) => fecha === diaElegido)) {
    const hoy = ahoraEnSalta().slice(0, 10);
    diaElegido = (conActividades.find(({ fecha }) => fecha >= hoy) || conActividades[0])?.fecha || "";
  }
  const sinFecha = actividades.filter(({ fecha }) => !fecha);
  return Calendario(dias, mesVisible, diaElegido, {
    anterior: mesVisible > mesActual,
    siguiente: mesVisible < sumarMeses(mesActual, LIMITES_ACTIVIDADES.mesesCalendario),
  }) + SeccionActividades("Todavía sin fecha", "Grupos que están buscando con quién empezar.", sinFecha);
}

async function mostrarListado() {
  await directorioListo;
  const filtros = Object.fromEntries(new FormData(filtrosActividades));
  const actividades = await RepositorioActividades.listar();
  const visibles = filtrarActividades(actividades, { ...filtros, emprendimiento: emprendimientoElegido?.id });
  const hayFiltros = Object.values(filtros).some((valor) => valor.trim()) || Boolean(emprendimientoElegido);
  const enPanel = ["modalidad", "costo", "organiza", "dias", "estado"].filter((campo) => filtros[campo]).length;
  const grupos = visibles.filter(esGrupo);
  const conFecha = visibles.filter((actividad) => !esGrupo(actividad));

  if (vistaListado === "calendario") {
    resultados.innerHTML = dibujarCalendario(visibles);
  } else if (visibles.length) {
    resultados.innerHTML = SeccionActividades("Próximas actividades", "Encuentros y talleres de una sola vez.", conFecha.filter(({ recurrencia }) => !recurrencia))
      + SeccionActividades("Actividades recurrentes", "Se repiten: podés sumarte cuando quieras, si hay lugar.", conFecha.filter(({ recurrencia }) => recurrencia))
      + SeccionActividades("Grupos de interés", "Vecinos que buscan con quién hacer algo seguido.", grupos);
    resultados.querySelectorAll("section > ul").forEach(mostrarPorPartes);
  } else {
    resultados.innerHTML = hayFiltros
      ? SinActividades("No encontramos actividades con esa búsqueda.", BOTON_QUITAR_FILTROS)
      : SinActividades("Todavía no hay actividades. ¿Proponés la primera?", EnlaceDemo("actividades.html"));
  }

  document.getElementById("cantidad-actividades").textContent = plural(visibles.length, "actividad", "actividades");
  document.getElementById("cantidad-filtros").textContent = enPanel ? ` (${enPanel})` : "";
  document.getElementById("limpiar-actividades").hidden = !hayFiltros;
  document.getElementById("de-emprendimiento").textContent = emprendimientoElegido ? `Organizadas por ${emprendimientoElegido.nombre}` : "";
  const propias = actividades.filter((actividad) => actividad.propia || participo(actividad)).length;
  document.getElementById("cantidad-propias").textContent = propias ? ` (${propias})` : "";
  document.querySelectorAll("[data-modo]").forEach((enlace) => {
    if (enlace.dataset.modo === vistaListado) enlace.setAttribute("aria-current", "true");
    else enlace.removeAttribute("aria-current");
  });
}

filtrosActividades.addEventListener("input", () => intentar(mostrarListado));
filtrosActividades.addEventListener("submit", (evento) => {
  evento.preventDefault();
  document.activeElement.blur();
});

document.addEventListener("click", (evento) => {
  if (!evento.target.closest("[data-limpiar-actividades]")) return;
  filtrosActividades.reset();
  emprendimientoElegido = undefined;
  history.replaceState(null, "", location.pathname + location.hash);
  intentar(mostrarListado);
  document.getElementById("buscar-actividades").focus();
});

resultados.addEventListener("click", async ({ target }) => {
  const dia = target.closest("[data-dia]");
  const mes = target.closest("[data-mes]");
  if (!dia && !mes) return;
  if (dia) diaElegido = dia.dataset.dia;
  if (mes) mesVisible = sumarMeses(mesVisible, Number(mes.dataset.mes));
  await mostrarListado();
  // Al redibujar se pierde el foco: vuelve al mismo botón o, si quedó
  // deshabilitado, al del otro lado.
  const mismo = resultados.querySelector(dia ? `[data-dia="${diaElegido}"]` : `[data-mes="${mes.dataset.mes}"]:enabled`);
  (mismo || resultados.querySelector("[data-mes]:enabled")).focus();
});

// Mis actividades

function participo(actividad) {
  return !actividad.propia && Boolean(solicitudActiva(actividad));
}

async function mostrarMisActividades() {
  const actividades = await RepositorioActividades.listar();
  const mias = actividades.filter(({ propia }) => propia);
  const organizo = mias.filter((actividad) => !estaArchivada(actividad));
  const archivadas = [...mias, ...actividades.filter(participo)].filter(estaArchivada);
  const enQueParticipo = actividades.filter((actividad) => participo(actividad) && !estaArchivada(actividad));

  const pendientes = (actividad) => {
    const cantidad = actividad.solicitudes.filter(({ estado }) => estado === "pendiente").length;
    return `${ParticipantesLegible(actividad)}${cantidad ? ` · <strong>${plural(cantidad, "solicitud pendiente", "solicitudes pendientes")}</strong>` : ""}`;
  };
  const miEstado = (actividad) => `Tu solicitud: ${ESTADOS_PARTICIPACION[solicitudActiva(actividad).estado].nombre}`;
  const seccion = (titulo, lista, vacio, detalle) => `<section class="seccion-actividades"><h2>${titulo}</h2>
    ${lista.length ? `<ul class="filas-actividades">${lista.map((actividad) => FilaActividad(actividad, { detalle: detalle?.(actividad) })).join("")}</ul>` : `<p class="campo__ayuda">${vacio}</p>`}
  </section>`;

  mostrar("lista-mis-actividades",
    seccion("Organizo", organizo, "Todavía no propusiste ninguna.", pendientes)
    + seccion("Participo", enQueParticipo, "Todavía no te sumaste a ninguna.", miEstado)
    + seccion("Archivadas", archivadas, "Acá van a quedar las que terminen o se cancelen."));
}

// Formulario

function mostrarImagen(mensaje = "") {
  mostrar("vista-previa", imagenElegida
    ? `<img src="${texto(direccionFoto(imagenElegida, 640, 400))}" alt="Imagen elegida"><button class="enlace" type="button" data-quitar-imagen>Quitar imagen</button>` : "");
  document.getElementById("mensaje-imagen").textContent = mensaje;
}

function mostrarError(mensaje) {
  const error = document.getElementById("error-actividad");
  error.textContent = mensaje;
  error.hidden = !mensaje;
}

function reiniciarFormulario() {
  const { fecha } = formularioActividad.elements;
  formularioActividad.reset();
  fecha.min = ahoraEnSalta().slice(0, 10);
  fecha.dataset.original = "";
  idEnEdicion = "";
  imagenElegida = null;
  fotosAnteriores = [];
  mostrarImagen();
  mostrarError("");
}

document.getElementById("actividad-imagen").addEventListener("change", ({ target }) => {
  const [archivo] = target.files;
  const mensaje = errorDeImagen(archivo);
  if (archivo && !mensaje) imagenElegida = { archivo, src: URL.createObjectURL(archivo) };
  target.value = "";
  mostrarImagen(mensaje);
});

document.getElementById("vista-previa").addEventListener("click", ({ target }) => {
  if (!target.closest("[data-quitar-imagen]")) return;
  imagenElegida = null;
  mostrarImagen();
  document.getElementById("actividad-imagen").focus();
});

formularioActividad.addEventListener("input", () => {
  [...formularioActividad.elements].forEach((control) => control.setCustomValidity?.(""));
  mostrarError("");
  ajustarFormulario(formularioActividad);
});

formularioActividad.addEventListener("submit", (evento) => {
  evento.preventDefault();
  if (!validarActividad(formularioActividad)) return;
  ocupar(document.getElementById("enviar-actividad"), async () => {
    const edicion = idEnEdicion;
    const id = await RepositorioActividades.publicar(leerActividad(formularioActividad, imagenElegida), { id: edicion || null, anteriores: fotosAnteriores });
    reiniciarFormulario();
    location.hash = `actividad/${id}`;
    mostrarAviso(edicion ? "Guardamos los cambios" : "Ya está publicada");
  }, formularioActividad);
});

// Solo se puede vincular un emprendimiento propio y aprobado.
async function mostrarMisEmprendimientos() {
  if (ES_DEMO || !hayIngreso()) return;
  const propios = await Conexion.llamar("mis_emprendimientos");
  mostrar("actividad-emprendimiento", opciones([["", "No"], ...propios.filter(({ estado }) => estado === "aprobado").map(({ id, nombre }) => [id, nombre])]));
}

// Al volver de las condiciones, lo escrito sigue en el formulario.
async function prepararFormulario(id) {
  if (id !== idEnEdicion) {
    reiniciarFormulario();
    await mostrarMisEmprendimientos();
    const actividad = id && await RepositorioActividades.obtener(id);
    if (actividad?.propia) {
      const { fecha } = formularioActividad.elements;
      idEnEdicion = id;
      imagenElegida = actividad.imagen;
      fotosAnteriores = actividad.fotos.map(({ ruta }) => ruta);
      if (actividad.fecha && actividad.fecha < fecha.min) fecha.min = actividad.fecha;
      fecha.dataset.original = actividad.fecha;
      completarActividad(formularioActividad, actividad);
      mostrarImagen();
    }
  }
  ajustarFormulario(formularioActividad);
  // La modalidad no cambia una vez publicada: ya puede haber participantes.
  document.getElementById("grupo-modalidad").hidden = Boolean(idEnEdicion);
  document.getElementById("grupo-proximamente").hidden = Boolean(idEnEdicion);
  document.getElementById("titulo-formulario").textContent = idEnEdicion ? "Editar actividad" : "Proponer una actividad";
  document.getElementById("enviar-actividad").textContent = idEnEdicion ? "Guardar cambios" : "Publicar";
}

// Detalle, participación y organización

async function mostrarDetalle() {
  await directorioListo;
  actividadAbierta = await RepositorioActividades.obtener(idAbierto);
  detalleActividad.innerHTML = actividadAbierta ? DetalleActividad(actividadAbierta) : PublicacionNoEncontrada("#lista", "Ver actividades");
}

// Hace el cambio, vuelve a dibujar el detalle, lo anuncia y lleva el foco al
// título de la parte que cambió.
function cambiar(boton, cambio, mensaje, idTitulo = "titulo-organizacion") {
  ocupar(boton, async () => {
    await cambio();
    await mostrarDetalle();
    mostrarAviso(mensaje);
    const titulo = document.getElementById(idTitulo) || detalleActividad.querySelector("h1");
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
  });
}

const FLUJOS = {
  "cancelar-participacion": [(id, solicitud) => RepositorioActividades.cancelarParticipacion(solicitud), "Cancelaste tu participación", "tu-participacion"],
  aceptar: [(id, solicitud) => RepositorioActividades.aceptar(solicitud), "Lugar confirmado"],
  rechazar: [(id, solicitud) => RepositorioActividades.rechazar(solicitud), "Solicitud no aceptada"],
  "pasar-a-espera": [(id, solicitud) => RepositorioActividades.pasarAEspera(solicitud), "Pasó a la lista de espera"],
  "abrir-inscripciones": [(id) => RepositorioActividades.abrirInscripciones(id), "Inscripciones abiertas"],
  "suspender-proxima": [(id) => RepositorioActividades.suspenderFecha(id, proximaFecha(actividadAbierta)), "Se suspendió la próxima fecha"],
  finalizar: [(id) => RepositorioActividades.cambiarEstado(id, "finalizada"), "Actividad finalizada"],
  cancelar: [(id) => RepositorioActividades.cambiarEstado(id, "cancelada"), "Actividad cancelada"],
  ...Object.fromEntries(Object.entries(ESTADOS_GRUPO).map(([estado, { nombre }]) => [
    `grupo-${estado}`, [(id) => RepositorioActividades.cambiarEstado(id, estado), `Estado: ${nombre}`],
  ])),
};

detalleActividad.addEventListener("click", ({ target }) => {
  const boton = target.closest("[data-flujo]");
  if (!boton) return;
  const [accion, mensaje, idTitulo] = FLUJOS[boton.dataset.flujo];
  cambiar(boton, () => accion(idAbierto, boton.dataset.solicitud), mensaje, idTitulo);
});

detalleActividad.addEventListener("input", ({ target }) => target.setCustomValidity?.(""));

detalleActividad.addEventListener("submit", (evento) => {
  const formulario = evento.target;
  if (!formulario.matches("[data-participar], [data-comunicar], [data-punto]")) return;
  evento.preventDefault();
  const boton = formulario.querySelector('[type="submit"]');
  if (formulario.matches("[data-participar]")) {
    const personas = Number(formulario.elements.personas?.value || 1);
    const responsable = Boolean(formulario.elements.responsable?.checked);
    cambiar(boton, () => RepositorioActividades.participar(idAbierto, { personas, responsable }), "Listo, le avisamos a quien organiza", "tu-participacion");
  }
  if (formulario.matches("[data-comunicar]")) {
    const { mensaje } = formulario.elements;
    mensaje.setCustomValidity(mensaje.value.trim() ? datoPersonal(mensaje.value) : "Completá este campo.");
    if (!formulario.reportValidity()) return;
    cambiar(boton, () => RepositorioActividades.comunicar(idAbierto, mensaje.value.trim()), "Publicamos la novedad");
  }
  if (formulario.matches("[data-punto]")) {
    cambiar(boton, () => RepositorioActividades.definirPunto(idAbierto, formulario.elements.detalle.value.trim()), "Guardamos el punto de encuentro");
  }
});

// Vistas

async function mostrarVista(alNavegar) {
  const [pedida, dato = ""] = location.hash.slice(1).split("/");
  const vista = Object.hasOwn(TITULOS_ACTIVIDADES, pedida) ? pedida : "lista";
  const seccion = { editar: "proponer", calendario: "lista" }[vista] || vista;
  const bloque = document.querySelector(`[data-vista="${seccion}"]`);
  const mismaSeccion = !bloque.hidden && seccion === "lista";

  if (idEnEdicion && !["proponer", "editar", "condiciones"].includes(vista)) reiniciarFormulario();
  if (seccion === "lista") {
    vistaListado = vista;
    await mostrarListado();
  }
  if (vista === "mis-actividades") await mostrarMisActividades();
  if (seccion === "proponer") await prepararFormulario(vista === "editar" ? decodeURIComponent(dato) : "");
  if (vista === "actividad") {
    idAbierto = decodeURIComponent(dato);
    await mostrarDetalle();
  }

  document.querySelectorAll("[data-vista]").forEach((otro) => { otro.hidden = otro !== bloque; });
  document.title = `${TITULOS_ACTIVIDADES[vista]} | El Mollar Conecta`;

  // Al alternar entre tarjetas y calendario se conserva el lugar en la página.
  if (alNavegar && mismaSeccion) {
    document.getElementById("barra-actividades").scrollIntoView({ block: "start" });
  } else if (alNavegar) {
    const titulo = bloque.querySelector("h1");
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

// Desde un detalle o las condiciones se vuelve a donde se estaba.
let vinoDeOtraVista = false;
document.querySelectorAll("[data-volver]").forEach((enlace) => enlace.addEventListener("click", (evento) => {
  if (!vinoDeOtraVista) return;
  evento.preventDefault();
  history.back();
}));
window.addEventListener("hashchange", () => {
  vinoDeOtraVista = true;
  intentar(() => mostrarVista(true));
});
intentar(() => mostrarVista(false));
