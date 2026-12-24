// Arma viajes.html: vistas, filtros, formularios y coordinación.
//
// Las vistas comparten una sola página: #ofrecer, #solicitar, #editar/id,
// #condiciones y #publicacion/id.

const filtrosViajes = document.getElementById("filtros-viajes");
const detalleViaje = document.getElementById("detalle-viaje");
const TITULOS_VIAJES = {
  lista: "Viajes compartidos",
  ofrecer: "Ofrecer viaje",
  solicitar: "Solicitar viaje",
  editar: "Editar viaje",
  condiciones: "Condiciones de uso",
  publicacion: "Detalle del viaje",
};
const VISTA_DEL_TIPO = { ofrece: "ofrecer", necesita: "solicitar" };
let idAbierto = null;

document.querySelectorAll("[data-icono]").forEach((lugar) => { lugar.innerHTML = Icono(lugar.dataset.icono); });
mostrar("campos-ofrecer", CamposOfrecer());
mostrar("campos-solicitar", CamposSolicitar());
document.getElementById("filtro-fecha").min = ahoraEnSalta().slice(0, 10);

// Listado

async function mostrarListado() {
  const viajes = await RepositorioViajes.listar();
  const destinoElegido = filtrosViajes.elements.destino.value;
  const destinos = [...new Set(filtrarViajes(viajes).map(({ destino }) => destino))].sort((a, b) => a.localeCompare(b, "es"));
  if (destinoElegido && !destinos.includes(destinoElegido)) destinos.push(destinoElegido);
  mostrar("filtro-destino", opciones([["", "Todos"], ...destinos.map((destino) => [destino, destino])]));
  // Por propiedad y no como "selected", para que reset() vuelva a "Todos".
  filtrosViajes.elements.destino.value = destinoElegido;

  const filtros = Object.fromEntries(new FormData(filtrosViajes));
  const hayFiltros = Boolean(filtros.fecha || filtros.destino);
  const visibles = filtrarViajes(viajes, filtros);

  [["ofrece", "No hay viajes disponibles"], ["necesita", "No hay pedidos de traslado"]].forEach(([tipo, vacio]) => {
    const deEsteTipo = visibles.filter((viaje) => viaje.tipo === tipo);
    document.getElementById(`seccion-${tipo}`).hidden = Boolean(filtros.tipo && filtros.tipo !== tipo);
    mostrar(`lista-${tipo}`, deEsteTipo.length
      ? deEsteTipo.map(TarjetaViaje).join("")
      : SinViajes(hayFiltros ? `${vacio} con esos filtros.` : `${vacio} por ahora.`, hayFiltros));
    mostrarPorPartes(document.getElementById(`lista-${tipo}`));
  });

  document.getElementById("cantidad-viajes").textContent = plural(visibles.length, "publicación", "publicaciones");
  document.getElementById("limpiar-viajes").hidden = !(hayFiltros || filtros.tipo);
}

filtrosViajes.addEventListener("change", () => intentar(mostrarListado));
filtrosViajes.addEventListener("submit", (evento) => evento.preventDefault());

document.addEventListener("click", (evento) => {
  if (!evento.target.closest("[data-limpiar-viajes]")) return;
  filtrosViajes.reset();
  intentar(mostrarListado);
  document.getElementById("filtro-fecha").focus();
});

// Formularios. dataset.edicion: el id del viaje que se está editando.

function formularioDe(tipo) {
  return document.querySelector(`[data-publicar="${tipo}"]`);
}

function reiniciarFormulario(formulario) {
  formulario.reset();
  formulario.elements.fecha.min = ahoraEnSalta().slice(0, 10);
  formulario.dataset.edicion = "";
  mostrarErrorDe(formulario, "");
}

function mostrarErrorDe(formulario, mensaje) {
  const error = formulario.querySelector(".error-formulario");
  error.textContent = mensaje;
  error.hidden = !mensaje;
}

document.querySelectorAll("[data-publicar]").forEach((formulario) => {
  const tipo = formulario.dataset.publicar;
  formulario.addEventListener("input", () => {
    [...formulario.elements].forEach((control) => control.setCustomValidity?.(""));
    mostrarErrorDe(formulario, "");
    actualizarCondicionales(formulario);
  });
  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    if (!validarViaje(formulario, tipo)) return;
    ocupar(formulario.querySelector('[type="submit"]'), async () => {
      const edicion = formulario.dataset.edicion;
      const id = await RepositorioViajes.publicar(leerViaje(formulario, tipo), edicion || null);
      reiniciarFormulario(formulario);
      location.hash = `publicacion/${id}`;
      mostrarAviso(edicion ? "Guardamos los cambios" : "Ya está publicado");
    }, formulario);
  });
});

// Devuelve la vista del formulario que corresponde. Al volver de las
// condiciones, lo escrito sigue ahí.
async function prepararFormulario(vista, id) {
  let tipo = vista === "ofrecer" ? "ofrece" : "necesita";
  if (vista === "editar") {
    const viaje = await RepositorioViajes.obtener(id);
    if (!viaje?.propia || viaje.cierre) return "lista";
    ({ tipo } = viaje);
    const formulario = formularioDe(tipo);
    if (formulario.dataset.edicion !== id) {
      reiniciarFormulario(formulario);
      completarViaje(formulario, viaje);
      formulario.dataset.edicion = id;
    }
  } else if (formularioDe(tipo).dataset.edicion) {
    reiniciarFormulario(formularioDe(tipo));
  }
  const formulario = formularioDe(tipo);
  const edita = Boolean(formulario.dataset.edicion);
  const seccion = formulario.closest("[data-vista]");
  seccion.querySelector("h1").textContent = edita ? "Editar viaje" : TITULOS_VIAJES[VISTA_DEL_TIPO[tipo]];
  formulario.querySelector('[type="submit"]').textContent = edita ? "Guardar cambios" : "Publicar";
  actualizarCondicionales(formulario);
  return VISTA_DEL_TIPO[tipo];
}

// Detalle y coordinación

async function mostrarDetalle() {
  const viaje = await RepositorioViajes.obtener(idAbierto);
  detalleViaje.innerHTML = viaje ? DetalleViaje(viaje) : PublicacionNoEncontrada("#lista", "Ver los viajes");
  return viaje;
}

// Hace un cambio, vuelve a dibujar el detalle y anuncia el estado nuevo.
function cambiarViaje(boton, cambio) {
  ocupar(boton, async () => {
    await cambio();
    const viaje = await mostrarDetalle();
    mostrarAviso(`Listo. Estado: ${ESTADOS_VIAJE[estadoDelViaje(viaje)].nombre}`);
    const titulo = document.getElementById("titulo-coordinacion");
    if (!titulo) return;
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
  });
}

const ACCIONES_FLUJO = {
  aceptar: (solicitud) => RepositorioViajes.aceptar(solicitud),
  rechazar: (solicitud) => RepositorioViajes.rechazar(solicitud),
  "cancelar-solicitud": (solicitud) => RepositorioViajes.cancelarSolicitud(solicitud),
  cancelar: () => RepositorioViajes.cerrar(idAbierto, "cancelado"),
  finalizar: () => RepositorioViajes.cerrar(idAbierto, "finalizado"),
};

detalleViaje.addEventListener("click", (evento) => {
  const boton = evento.target.closest("[data-flujo]");
  if (boton) cambiarViaje(boton, () => ACCIONES_FLUJO[boton.dataset.flujo](boton.dataset.solicitud));
});

detalleViaje.addEventListener("submit", (evento) => {
  if (!evento.target.matches("[data-responder]")) return;
  evento.preventDefault();
  const lugares = Number(new FormData(evento.target).get("lugares"));
  cambiarViaje(evento.target.querySelector('[type="submit"]'), () => RepositorioViajes.responder(idAbierto, lugares));
});

// Vistas

async function mostrarVista(alNavegar) {
  const [pedida, dato = ""] = location.hash.slice(1).split("/");
  let vista = Object.hasOwn(TITULOS_VIAJES, pedida) ? pedida : "lista";
  document.title = `${TITULOS_VIAJES[vista]} | El Mollar Conecta`;

  if (["ofrecer", "solicitar", "editar"].includes(vista)) vista = await prepararFormulario(vista, decodeURIComponent(dato));
  if (vista === "lista") await mostrarListado();
  if (vista === "publicacion") {
    idAbierto = decodeURIComponent(dato);
    await mostrarDetalle();
  }

  document.querySelectorAll("[data-vista]").forEach((seccion) => { seccion.hidden = seccion.dataset.vista !== vista; });

  if (alNavegar) {
    const titulo = document.querySelector(`[data-vista="${vista}"] h1`);
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

// Desde las condiciones se vuelve a donde se estaba: el formulario sigue completo.
document.getElementById("volver-condiciones").addEventListener("click", (evento) => {
  if (!vinoDeOtraVista) return;
  evento.preventDefault();
  history.back();
});

let vinoDeOtraVista = false;
window.addEventListener("hashchange", () => {
  vinoDeOtraVista = true;
  intentar(() => mostrarVista(true));
});
intentar(() => mostrarVista(false));
