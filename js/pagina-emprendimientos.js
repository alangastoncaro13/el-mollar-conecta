// Pantalla del directorio: buscador, categoría, orden, vista y tarjetas.

const buscador = document.getElementById("buscar");
const selector = document.getElementById("categoria");
const listado = document.getElementById("directorio");
const parametros = new URLSearchParams(location.search);
let descendente = parametros.get("orden") === "za";
let vista = parametros.get("vista") === "lista" ? "lista" : "tarjetas";

mostrar("vistas", BotonVista("tarjetas", "Ver en tarjetas", "layout-grid") + BotonVista("lista", "Ver en lista", "list"));

buscador.value = parametros.get("buscar") || "";

function actualizarDirectorio() {
  const busqueda = buscador.value.trim();
  const categoria = selector.value;
  const resultados = filtrarEmprendimientos({ busqueda, categoria, descendente });

  mostrar("directorio", resultados.length ? resultados.map(TarjetaDirectorio).join("") : SinResultados());
  mostrar("orden", `${Icono("arrow-up-down")}<span><span class="solo-lector">Orden por nombre: </span>${descendente ? "Z a A" : "A a Z"}</span>`);
  listado.classList.toggle("directorio--lista", vista === "lista");
  document.getElementById("limpiar").hidden = !busqueda && !categoria;
  document.getElementById("cantidad").textContent =
    resultados.length === 1 ? "1 emprendimiento" : `${resultados.length} emprendimientos`;
  document.querySelectorAll("[data-vista]").forEach((boton) => {
    boton.setAttribute("aria-pressed", boton.dataset.vista === vista);
  });

  // La dirección guarda la búsqueda: se puede compartir y volver atrás.
  const consulta = new URLSearchParams();
  if (busqueda) consulta.set("buscar", busqueda);
  if (categoria) consulta.set("categoria", categoria);
  if (descendente) consulta.set("orden", "za");
  if (vista === "lista") consulta.set("vista", vista);
  history.replaceState(null, "", consulta.size ? `?${consulta}` : location.pathname);
}

buscador.addEventListener("input", actualizarDirectorio);
selector.addEventListener("change", actualizarDirectorio);
document.getElementById("busqueda").addEventListener("submit", (evento) => {
  evento.preventDefault();
  buscador.blur();
});

document.getElementById("orden").addEventListener("click", () => {
  descendente = !descendente;
  actualizarDirectorio();
});

document.addEventListener("click", (evento) => {
  const boton = evento.target.closest("[data-vista]");
  if (boton) {
    vista = boton.dataset.vista;
    actualizarDirectorio();
  }
  if (evento.target.closest("[data-limpiar]")) {
    selector.value = "";
    buscador.value = "";
    actualizarDirectorio();
    buscador.focus();
  }
});

Directorio.cargar().then(() => {
  mostrar("categoria", OpcionesCategoria("Todas las categorías"));
  selector.value = buscarCategoria(parametros.get("categoria")) ? parametros.get("categoria") : "";
  actualizarDirectorio();
});
