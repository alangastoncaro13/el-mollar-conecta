// Arma ayuda.html: vistas, filtros, formulario y coordinación.
//
// Las vistas comparten una sola página para que las pruebas sigan en memoria al
// pasar de una a otra: #publicar/necesita, #publicar/ofrece, #condiciones y
// #publicacion/id.

const filtrosAyuda = document.getElementById("filtros-ayuda");
const formularioAyuda = document.getElementById("formulario-ayuda");
const detalleAyuda = document.getElementById("detalle-ayuda");
const TITULOS_AYUDA = {
  lista: "Ayuda vecinal",
  publicar: "Publicar en Ayuda vecinal",
  condiciones: "Condiciones de uso",
  publicacion: "Detalle de la publicación",
};
let idAbierto = null;
let imagenElegida = "";

document.querySelectorAll("[data-icono]").forEach((lugar) => { lugar.innerHTML = Icono(lugar.dataset.icono); });
mostrar("campos-ayuda", CamposAyuda());
const vistaPrevia = document.getElementById("vista-previa");
mostrar("filtro-categoria", opcionesCategoriaAyuda("Todas"));
mostrar("filtro-estado", opciones([["", "Activas"], ...Object.entries(ESTADOS_AYUDA).map(([id, { nombre }]) => [id, nombre])]));

// ayuda.html?categoria=donaciones abre el listado con esa categoría elegida.
const categoriaPedida = new URLSearchParams(location.search).get("categoria");
if (categoriaAyuda(categoriaPedida)) filtrosAyuda.elements.categoria.value = categoriaPedida;

// Listado

async function mostrarListado() {
  const filtros = Object.fromEntries(new FormData(filtrosAyuda));
  const hayFiltros = Object.values(filtros).some(Boolean);
  const visibles = filtrarAyuda(await RepositorioAyuda.listar(), filtros);

  mostrar("lista-ayuda", visibles.length ? visibles.map(TarjetaAyuda).join("") : SinAyuda(hayFiltros));
  document.getElementById("cantidad-ayuda").textContent = plural(visibles.length, "publicación", "publicaciones");
  document.getElementById("limpiar-ayuda").hidden = !hayFiltros;
}

filtrosAyuda.addEventListener("change", mostrarListado);
filtrosAyuda.addEventListener("submit", (evento) => evento.preventDefault());

document.addEventListener("click", (evento) => {
  if (!evento.target.closest("[data-limpiar-ayuda]")) return;
  filtrosAyuda.reset();
  mostrarListado();
  document.getElementById("filtro-categoria").focus();
});

// Formulario

function mostrarVistaPrevia() {
  const archivo = formularioAyuda.elements.imagen.files[0];
  imagenElegida = archivo && !errorDeImagen(archivo) ? URL.createObjectURL(archivo) : "";
  vistaPrevia.hidden = !archivo;
  const imagen = vistaPrevia.querySelector("img");
  imagen.hidden = !imagenElegida;
  imagen.src = imagenElegida;
}

function reiniciarFormulario() {
  formularioAyuda.reset();
  mostrarVistaPrevia();
  actualizarCondicionales(formularioAyuda);
}

formularioAyuda.addEventListener("input", () => {
  [...formularioAyuda.elements].forEach((control) => control.setCustomValidity?.(""));
  actualizarCondicionales(formularioAyuda);
});
formularioAyuda.elements.imagen.addEventListener("change", mostrarVistaPrevia);
formularioAyuda.querySelector("[data-quitar-imagen]").addEventListener("click", () => {
  const { imagen } = formularioAyuda.elements;
  imagen.value = "";
  imagen.setCustomValidity("");
  mostrarVistaPrevia();
  imagen.focus();
});
formularioAyuda.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  if (!validarAyuda(formularioAyuda)) return;
  const { id } = await RepositorioAyuda.publicar(leerAyuda(formularioAyuda, imagenElegida));
  reiniciarFormulario();
  location.hash = `publicacion/${id}`;
});

// Detalle y coordinación

async function mostrarDetalle() {
  const publicacion = await RepositorioAyuda.obtener(idAbierto);
  detalleAyuda.innerHTML = publicacion
    ? DetalleAyuda(publicacion)
    : `<div class="sin-resultados"><h1>No encontramos esta publicación</h1>
       <p>Las publicaciones de prueba se borran al recargar la página.</p>
       <a class="boton" href="#lista">Ver las publicaciones</a></div>`;
}

const ACCIONES_AYUDA = {
  async responder() {
    const { propia, respuestas } = await RepositorioAyuda.obtener(idAbierto);
    await RepositorioAyuda.responder(idAbierto, { nombre: propia ? `Vecino de ejemplo ${respuestas.length + 1}` : "Vos" });
  },
  aceptar: (respuesta) => RepositorioAyuda.aceptar(idAbierto, respuesta),
  rechazar: (respuesta) => RepositorioAyuda.rechazar(idAbierto, respuesta),
  "cancelar-respuesta": (respuesta) => RepositorioAyuda.cancelarRespuesta(idAbierto, respuesta),
  resolver: () => RepositorioAyuda.cerrar(idAbierto, "resuelto"),
  cancelar: () => RepositorioAyuda.cerrar(idAbierto, "cancelado"),
};

// Hace el cambio, vuelve a dibujar el detalle y anuncia el estado nuevo.
detalleAyuda.addEventListener("click", async (evento) => {
  const boton = evento.target.closest("[data-flujo]");
  if (!boton) return;
  const anuncio = document.getElementById("anuncio-ayuda");
  try {
    await ACCIONES_AYUDA[boton.dataset.flujo](boton.dataset.solicitud);
    await mostrarDetalle();
    anuncio.textContent = `Estado: ${ESTADOS_AYUDA[estadoDeAyuda(await RepositorioAyuda.obtener(idAbierto))].nombre}`;
    const titulo = document.getElementById("titulo-coordinacion");
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
  } catch (error) {
    anuncio.textContent = error.message;
  }
});

// Vistas

async function mostrarVista(alNavegar) {
  const [pedida, dato = ""] = location.hash.slice(1).split("/");
  const vista = Object.hasOwn(TITULOS_AYUDA, pedida) ? pedida : "lista";

  if (vista === "lista") await mostrarListado();
  if (vista === "publicar") {
    if (Object.hasOwn(TIPOS_AYUDA, dato)) formularioAyuda.elements.tipo.value = dato;
    actualizarCondicionales(formularioAyuda);
  }
  if (vista === "publicacion") {
    idAbierto = decodeURIComponent(dato);
    document.getElementById("anuncio-ayuda").textContent = "";
    await mostrarDetalle();
  }

  document.querySelectorAll("[data-vista]").forEach((seccion) => { seccion.hidden = seccion.dataset.vista !== vista; });
  document.title = `${TITULOS_AYUDA[vista]} | El Mollar Conecta`;

  if (alNavegar) {
    const titulo = document.querySelector(`[data-vista="${vista}"] h1`);
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

// Desde las condiciones se vuelve a donde se estaba: el formulario sigue completo.
let vinoDeOtraVista = false;
document.getElementById("volver-condiciones").addEventListener("click", (evento) => {
  if (!vinoDeOtraVista) return;
  evento.preventDefault();
  history.back();
});
window.addEventListener("hashchange", () => {
  vinoDeOtraVista = true;
  mostrarVista(true);
});
mostrarVista(false);
