// Arma ayuda.html: vistas, filtros, formulario y coordinación.
//
// Las vistas comparten una sola página: #publicar/necesita, #publicar/ofrece,
// #editar/id, #condiciones y #publicacion/id.

const filtrosAyuda = document.getElementById("filtros-ayuda");
const formularioAyuda = document.getElementById("formulario-ayuda");
const detalleAyuda = document.getElementById("detalle-ayuda");
const TITULOS_AYUDA = {
  lista: "Ayuda vecinal",
  publicar: "Publicar en Ayuda vecinal",
  editar: "Editar publicación",
  condiciones: "Condiciones de uso",
  publicacion: "Detalle de la publicación",
};
let idAbierto = null;
let idEnEdicion = "";
let fotosElegidas = [];
let fotosAnteriores = [];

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
  mostrarPorPartes(document.getElementById("lista-ayuda"));
  document.getElementById("cantidad-ayuda").textContent = plural(visibles.length, "publicación", "publicaciones");
  document.getElementById("limpiar-ayuda").hidden = !hayFiltros;
}

filtrosAyuda.addEventListener("change", () => intentar(mostrarListado));
filtrosAyuda.addEventListener("submit", (evento) => evento.preventDefault());

document.addEventListener("click", (evento) => {
  if (!evento.target.closest("[data-limpiar-ayuda]")) return;
  filtrosAyuda.reset();
  intentar(mostrarListado);
  document.getElementById("filtro-categoria").focus();
});

// Formulario

function mostrarFoto(mensaje = "") {
  const [foto] = fotosElegidas;
  vistaPrevia.hidden = !foto;
  if (foto) vistaPrevia.querySelector("img").src = foto.src;
  document.getElementById("mensaje-imagen").textContent = mensaje;
}

function mostrarError(mensaje) {
  const error = formularioAyuda.querySelector(".error-formulario");
  error.textContent = mensaje;
  error.hidden = !mensaje;
}

function reiniciarFormulario() {
  formularioAyuda.reset();
  idEnEdicion = "";
  fotosElegidas = [];
  fotosAnteriores = [];
  mostrarFoto();
  mostrarError("");
}

formularioAyuda.addEventListener("input", () => {
  [...formularioAyuda.elements].forEach((control) => control.setCustomValidity?.(""));
  mostrarError("");
  actualizarCondicionales(formularioAyuda);
});
formularioAyuda.elements.imagen.addEventListener("change", ({ target }) => {
  const [archivo] = target.files;
  const mensaje = errorDeImagen(archivo);
  if (archivo && !mensaje) fotosElegidas = [{ archivo, src: URL.createObjectURL(archivo) }];
  target.value = "";
  mostrarFoto(mensaje);
});
formularioAyuda.querySelector("[data-quitar-imagen]").addEventListener("click", () => {
  fotosElegidas = [];
  mostrarFoto();
  formularioAyuda.elements.imagen.focus();
});
formularioAyuda.addEventListener("submit", (evento) => {
  evento.preventDefault();
  if (!validarAyuda(formularioAyuda)) return;
  ocupar(document.getElementById("enviar-ayuda"), async () => {
    const edicion = idEnEdicion;
    const id = await RepositorioAyuda.publicar(leerAyuda(formularioAyuda, fotosElegidas), { id: edicion || null, anteriores: fotosAnteriores });
    reiniciarFormulario();
    location.hash = `publicacion/${id}`;
    mostrarAviso(edicion ? "Guardamos los cambios" : "Ya está publicado");
  }, formularioAyuda);
});

// Al volver de las condiciones, lo escrito sigue en el formulario.
async function prepararFormulario(id) {
  if (id !== idEnEdicion) {
    reiniciarFormulario();
    const publicacion = id && await RepositorioAyuda.obtener(id);
    if (publicacion?.propia) {
      idEnEdicion = id;
      fotosElegidas = publicacion.fotos;
      fotosAnteriores = publicacion.fotos.map(({ ruta }) => ruta);
      completarAyuda(formularioAyuda, publicacion);
      mostrarFoto();
    }
  }
  document.getElementById("titulo-formulario").textContent = idEnEdicion ? "Editar publicación" : "Nueva publicación";
  document.getElementById("enviar-ayuda").textContent = idEnEdicion ? "Guardar cambios" : "Publicar";
}

// Detalle y coordinación

async function mostrarDetalle() {
  const publicacion = await RepositorioAyuda.obtener(idAbierto);
  detalleAyuda.innerHTML = publicacion ? DetalleAyuda(publicacion) : PublicacionNoEncontrada("#lista", "Ver las publicaciones");
  return publicacion;
}

const ACCIONES_AYUDA = {
  responder: () => RepositorioAyuda.responder(idAbierto),
  aceptar: (respuesta) => RepositorioAyuda.aceptar(respuesta),
  rechazar: (respuesta) => RepositorioAyuda.rechazar(respuesta),
  "cancelar-solicitud": (respuesta) => RepositorioAyuda.cancelarRespuesta(respuesta),
  resolver: () => RepositorioAyuda.cerrar(idAbierto, "resuelto"),
  cancelar: () => RepositorioAyuda.cerrar(idAbierto, "cancelado"),
};

// Hace el cambio, vuelve a dibujar el detalle y anuncia el estado nuevo.
detalleAyuda.addEventListener("click", (evento) => {
  const boton = evento.target.closest("[data-flujo]");
  if (!boton) return;
  ocupar(boton, async () => {
    await ACCIONES_AYUDA[boton.dataset.flujo](boton.dataset.solicitud);
    const publicacion = await mostrarDetalle();
    mostrarAviso(`Listo. Estado: ${ESTADOS_AYUDA[estadoDeAyuda(publicacion)].nombre}`);
    const titulo = document.getElementById("titulo-coordinacion");
    if (!titulo) return;
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
  });
});

// Vistas

async function mostrarVista(alNavegar) {
  const [pedida, dato = ""] = location.hash.slice(1).split("/");
  const vista = Object.hasOwn(TITULOS_AYUDA, pedida) ? pedida : "lista";

  if (vista === "lista") await mostrarListado();
  const seccion = vista === "editar" ? "publicar" : vista;
  if (idEnEdicion && !["editar", "publicar", "condiciones"].includes(vista)) reiniciarFormulario();
  if (seccion === "publicar") {
    await prepararFormulario(vista === "editar" ? decodeURIComponent(dato) : "");
    if (Object.hasOwn(TIPOS_AYUDA, dato)) formularioAyuda.elements.tipo.value = dato;
    actualizarCondicionales(formularioAyuda);
  }
  if (vista === "publicacion") {
    idAbierto = decodeURIComponent(dato);
    await mostrarDetalle();
  }

  document.querySelectorAll("[data-vista]").forEach((bloque) => { bloque.hidden = bloque.dataset.vista !== seccion; });
  document.title = `${TITULOS_AYUDA[vista]} | El Mollar Conecta`;

  if (alNavegar) {
    const titulo = document.querySelector(`[data-vista="${seccion}"] h1`);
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
  intentar(() => mostrarVista(true));
});
intentar(() => mostrarVista(false));
