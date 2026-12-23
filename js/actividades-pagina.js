// Arma actividades.html: vistas, filtros, calendario, formulario y detalle.
//
// Las vistas comparten una sola página para que las pruebas sigan en memoria al
// pasar de una a otra: #calendario, #proponer, #editar/id, #actividad/id,
// #mis-actividades y #condiciones.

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
let emprendimientoElegido = buscarEmprendimiento(parametros.get("emprendimiento"));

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
  } else {
    resultados.innerHTML = SinActividades("No encontramos actividades con esa búsqueda.", BOTON_QUITAR_FILTROS);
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

filtrosActividades.addEventListener("input", mostrarListado);
filtrosActividades.addEventListener("submit", (evento) => {
  evento.preventDefault();
  document.activeElement.blur();
});

document.addEventListener("click", (evento) => {
  if (!evento.target.closest("[data-limpiar-actividades]")) return;
  filtrosActividades.reset();
  emprendimientoElegido = undefined;
  history.replaceState(null, "", location.pathname + location.hash);
  mostrarListado();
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

function participo({ propia, solicitudes }) {
  return !propia && solicitudes.some(({ nombre, estado }) => nombre === "Vos" && !["cancelada", "rechazada"].includes(estado));
}

async function mostrarMisActividades() {
  const actividades = await RepositorioActividades.listar();
  const mias = actividades.filter(({ propia }) => propia);
  const organizo = mias.filter((actividad) => !estaArchivada(actividad));
  const archivadas = [...mias, ...actividades.filter(participo)].filter(estaArchivada);
  const enQueParticipo = actividades.filter((actividad) => participo(actividad) && !estaArchivada(actividad));

  const pendientes = (actividad) => {
    const cantidad = solicitudesEn(actividad, "pendiente").length;
    return `${ParticipantesLegible(actividad)}${cantidad ? ` · <strong>${plural(cantidad, "solicitud pendiente", "solicitudes pendientes")}</strong>` : ""}`;
  };
  const miEstado = ({ solicitudes }) => `Tu solicitud: ${ESTADOS_PARTICIPACION[solicitudes.findLast(({ nombre }) => nombre === "Vos").estado].nombre}`;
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
  mostrarImagen();
  mostrarError("");
}

document.getElementById("actividad-imagen").addEventListener("change", ({ target }) => {
  const [archivo] = target.files;
  const mensaje = errorDeImagen(archivo);
  if (archivo && !mensaje) imagenElegida = { src: URL.createObjectURL(archivo) };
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

formularioActividad.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  if (!validarActividad(formularioActividad)) return;
  const datos = leerActividad(formularioActividad, imagenElegida);
  try {
    let id = idEnEdicion;
    if (id) await RepositorioActividades.editar(id, datos);
    else ({ id } = await RepositorioActividades.publicar(datos));
    reiniciarFormulario();
    location.hash = `actividad/${id}`;
  } catch (error) {
    mostrarError(error.message);
  }
});

// Al volver de las condiciones, lo escrito sigue en el formulario.
async function prepararFormulario(id) {
  if (id !== idEnEdicion) {
    reiniciarFormulario();
    const actividad = id && await RepositorioActividades.obtener(id);
    if (actividad?.propia) {
      const { fecha } = formularioActividad.elements;
      idEnEdicion = id;
      imagenElegida = actividad.imagen;
      if (actividad.fecha && actividad.fecha < fecha.min) fecha.min = actividad.fecha;
      fecha.dataset.original = actividad.fecha;
      completarActividad(formularioActividad, actividad);
      mostrarImagen();
    }
  }
  ajustarFormulario(formularioActividad);
  // La modalidad no cambia una vez publicada: ya puede haber participantes.
  document.getElementById("grupo-modalidad").hidden = Boolean(idEnEdicion);
  document.getElementById("titulo-formulario").textContent = idEnEdicion ? "Editar actividad" : "Proponer una actividad";
  document.getElementById("enviar-actividad").textContent = idEnEdicion ? "Guardar cambios de prueba" : "Probar publicación";
}

// Detalle, participación y organización

async function mostrarDetalle() {
  const actividad = await RepositorioActividades.obtener(idAbierto);
  detalleActividad.innerHTML = actividad
    ? DetalleActividad(actividad)
    : `<div class="sin-resultados"><h1>No encontramos esta actividad</h1>
       <p>Las actividades de prueba se borran al recargar la página.</p>
       <a class="boton" href="#lista">Ver actividades</a></div>`;
}

async function compartir() {
  const { titulo, propia } = await RepositorioActividades.obtener(idAbierto);
  if (propia) {
    mostrarAviso("Es una prueba: solo se ve en esta pestaña y no se puede compartir");
    return;
  }
  const datos = { title: `${titulo} (ejemplo)`, text: "Actividad de ejemplo en El Mollar Conecta", url: location.href };
  try {
    if (navigator.share) {
      await navigator.share(datos);
    } else {
      await navigator.clipboard.writeText(datos.url);
      mostrarAviso("Enlace copiado");
    }
  } catch (error) {
    if (error.name !== "AbortError") mostrarAviso("No se pudo compartir. Copiá la dirección del navegador");
  }
}

// Hace el cambio, vuelve a dibujar el detalle, lo anuncia y lleva el foco al
// título de la parte que cambió.
async function cambiar(cambio, mensaje, idTitulo = "titulo-organizacion") {
  try {
    await cambio();
    await mostrarDetalle();
    mostrarAviso(mensaje);
    const titulo = document.getElementById(idTitulo) || document.getElementById("titulo-organizacion");
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
  } catch (error) {
    mostrarAviso(error.message);
  }
}

const FLUJOS = {
  "cancelar-participacion": [(id, solicitud) => RepositorioActividades.cancelarParticipacion(id, solicitud), "Cancelaste tu participación de prueba", "tu-participacion"],
  aceptar: [(id, solicitud) => RepositorioActividades.aceptar(id, solicitud), "Lugar confirmado"],
  rechazar: [(id, solicitud) => RepositorioActividades.rechazar(id, solicitud), "Solicitud no aceptada"],
  "pasar-a-espera": [(id, solicitud) => RepositorioActividades.pasarAEspera(id, solicitud), "Pasó a la lista de espera"],
  simular: [(id) => RepositorioActividades.participar(id, { nombre: "Vecino de prueba" }), "Solicitud simulada"],
  "abrir-inscripciones": [(id) => RepositorioActividades.abrirInscripciones(id), "Inscripciones abiertas"],
  "suspender-proxima": [(id) => RepositorioActividades.suspenderProxima(id), "Se suspendió la próxima fecha"],
  finalizar: [(id) => RepositorioActividades.cerrar(id, "finalizada"), "Actividad finalizada y archivada"],
  cancelar: [(id) => RepositorioActividades.cerrar(id, "cancelada"), "Actividad cancelada"],
  ...Object.fromEntries(Object.entries(ESTADOS_GRUPO).map(([estado, { nombre }]) => [
    `grupo-${estado}`, [(id) => RepositorioActividades.cambiarGrupo(id, estado), `Estado: ${nombre}`],
  ])),
};

detalleActividad.addEventListener("click", async ({ target }) => {
  if (target.closest("[data-compartir]")) await compartir();
  const boton = target.closest("[data-flujo]");
  if (!boton) return;
  const [accion, mensaje, idTitulo] = FLUJOS[boton.dataset.flujo];
  await cambiar(() => accion(idAbierto, boton.dataset.solicitud), mensaje, idTitulo);
});

detalleActividad.addEventListener("input", ({ target }) => target.setCustomValidity?.(""));

detalleActividad.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const formulario = evento.target;
  if (formulario.matches("[data-participar]")) {
    const personas = Number(formulario.elements.personas?.value || 1);
    await cambiar(() => RepositorioActividades.participar(idAbierto, { nombre: "Vos", personas }), "Es una prueba: nadie recibió tu solicitud", "tu-participacion");
  }
  if (formulario.matches("[data-comunicar]")) {
    const { mensaje } = formulario.elements;
    mensaje.setCustomValidity(mensaje.value.trim() ? datoPersonal(mensaje.value) : "Completá este campo.");
    if (!formulario.reportValidity()) return;
    await cambiar(() => RepositorioActividades.comunicar(idAbierto, mensaje.value.trim()), "Novedad agregada de prueba");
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
  mostrarVista(true);
});
mostrarVista(false);
