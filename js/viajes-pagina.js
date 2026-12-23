// Arma viajes.html: vistas, filtros, formularios y coordinación.
//
// Las vistas comparten una sola página para que las pruebas sigan en memoria al
// pasar de una a otra: #ofrecer, #solicitar, #condiciones y #publicacion/id.

const filtrosViajes = document.getElementById("filtros-viajes");
const detalleViaje = document.getElementById("detalle-viaje");
const TITULOS_VIAJES = {
  lista: "Viajes compartidos",
  ofrecer: "Ofrecer viaje",
  solicitar: "Solicitar viaje",
  condiciones: "Condiciones de uso",
  publicacion: "Detalle del viaje",
};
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
  });

  document.getElementById("cantidad-viajes").textContent = plural(visibles.length, "publicación", "publicaciones");
  document.getElementById("limpiar-viajes").hidden = !(hayFiltros || filtros.tipo);
}

filtrosViajes.addEventListener("change", mostrarListado);
filtrosViajes.addEventListener("submit", (evento) => evento.preventDefault());

document.addEventListener("click", (evento) => {
  if (!evento.target.closest("[data-limpiar-viajes]")) return;
  filtrosViajes.reset();
  mostrarListado();
  document.getElementById("filtro-fecha").focus();
});

// Formularios

document.querySelectorAll("[data-publicar]").forEach((formulario) => {
  const tipo = formulario.dataset.publicar;
  const limpiarErrores = () => [...formulario.elements].forEach((control) => control.setCustomValidity?.(""));

  actualizarCondicionales(formulario);
  formulario.addEventListener("input", () => {
    limpiarErrores();
    actualizarCondicionales(formulario);
  });
  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (!validarViaje(formulario, tipo)) return;
    const viaje = await RepositorioViajes.publicar(leerViaje(formulario, tipo));
    formulario.reset();
    actualizarCondicionales(formulario);
    location.hash = `publicacion/${viaje.id}`;
  });
});

// Detalle y coordinación

async function mostrarDetalle() {
  const viaje = await RepositorioViajes.obtener(idAbierto);
  detalleViaje.innerHTML = viaje
    ? DetalleViaje(viaje)
    : `<div class="sin-resultados"><h1>No encontramos esta publicación</h1>
       <p>Las publicaciones de prueba se borran al recargar la página.</p>
       <a class="boton" href="#lista">Ver los viajes</a></div>`;
}

// Hace un cambio, vuelve a dibujar el detalle y anuncia el estado nuevo.
async function cambiarViaje(cambio) {
  const anuncio = document.getElementById("anuncio-viaje");
  try {
    await cambio();
    await mostrarDetalle();
    const viaje = await RepositorioViajes.obtener(idAbierto);
    anuncio.textContent = `Estado: ${ESTADOS_VIAJE[estadoDelViaje(viaje)].nombre}`;
    const titulo = document.getElementById("titulo-coordinacion");
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
  } catch (error) {
    anuncio.textContent = error.message;
  }
}

const ACCIONES_FLUJO = {
  aceptar: (solicitud) => RepositorioViajes.aceptar(idAbierto, solicitud),
  rechazar: (solicitud) => RepositorioViajes.rechazar(idAbierto, solicitud),
  "cancelar-solicitud": (solicitud) => RepositorioViajes.cancelarSolicitud(idAbierto, solicitud),
  cancelar: () => RepositorioViajes.cerrar(idAbierto, "cancelado"),
  finalizar: () => RepositorioViajes.cerrar(idAbierto, "finalizado"),
};

detalleViaje.addEventListener("click", (evento) => {
  const boton = evento.target.closest("[data-flujo]");
  if (boton) cambiarViaje(() => ACCIONES_FLUJO[boton.dataset.flujo](boton.dataset.solicitud));
});

detalleViaje.addEventListener("submit", (evento) => {
  evento.preventDefault();
  if (!evento.target.matches("[data-responder]")) return;
  const lugares = Number(new FormData(evento.target).get("lugares"));
  cambiarViaje(async () => {
    const viaje = await RepositorioViajes.obtener(idAbierto);
    const nombre = viaje.propia ? `Vecino de ejemplo ${viaje.solicitudes.length + 1}` : "Vos";
    await RepositorioViajes.responder(idAbierto, { nombre, lugares });
  });
});

// Vistas

async function mostrarVista(alNavegar) {
  const [pedida, id] = location.hash.slice(1).split("/");
  const vista = Object.hasOwn(TITULOS_VIAJES, pedida) ? pedida : "lista";

  if (vista === "lista") await mostrarListado();
  if (vista === "publicacion") {
    idAbierto = decodeURIComponent(id || "");
    document.getElementById("anuncio-viaje").textContent = "";
    await mostrarDetalle();
  }

  document.querySelectorAll("[data-vista]").forEach((seccion) => { seccion.hidden = seccion.dataset.vista !== vista; });
  document.title = `${TITULOS_VIAJES[vista]} | El Mollar Conecta`;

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
  mostrarVista(true);
});
mostrarVista(false);
