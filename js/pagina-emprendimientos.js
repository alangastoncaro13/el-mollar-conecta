// Pantalla del directorio: buscador, filtros y tarjetas.

const buscador = document.getElementById("buscar");
const parametros = new URLSearchParams(location.search);
let categoriaActiva = buscarCategoria(parametros.get("categoria")) ? parametros.get("categoria") : "";
buscador.value = parametros.get("buscar") || "";

mostrar("directorio-buscador-icono", Icono("search"));
mostrar("filtros", [{ id: "", nombre: "Todas" }, ...CATEGORIAS].map((categoria) => FiltroCategoria(categoria, categoriaActiva)).join(""));

function actualizarDirectorio() {
  const busqueda = buscador.value.trim();
  const resultados = filtrarEmprendimientos({ busqueda, categoria: categoriaActiva });

  mostrar("directorio", resultados.length ? resultados.map(TarjetaDirectorio).join("") : SinResultados());
  document.getElementById("cantidad").textContent =
    resultados.length === 1 ? "1 emprendimiento" : `${resultados.length} emprendimientos`;
  document.querySelectorAll("[data-categoria]").forEach((filtro) => {
    filtro.setAttribute("aria-pressed", filtro.dataset.categoria === categoriaActiva);
  });

  // La dirección guarda la búsqueda: se puede compartir y volver atrás.
  const consulta = new URLSearchParams();
  if (busqueda) consulta.set("buscar", busqueda);
  if (categoriaActiva) consulta.set("categoria", categoriaActiva);
  history.replaceState(null, "", consulta.size ? `?${consulta}` : location.pathname);
}

buscador.addEventListener("input", actualizarDirectorio);
document.getElementById("busqueda").addEventListener("submit", (evento) => {
  evento.preventDefault();
  buscador.blur();
});

document.addEventListener("click", (evento) => {
  const filtro = evento.target.closest("[data-categoria]");
  if (filtro) {
    categoriaActiva = filtro.dataset.categoria;
    actualizarDirectorio();
  }
  if (evento.target.closest("[data-limpiar]")) {
    categoriaActiva = "";
    buscador.value = "";
    actualizarDirectorio();
    buscador.focus();
  }
});

actualizarDirectorio();
document.querySelector('.filtro[aria-pressed="true"]').scrollIntoView({ block: "nearest", inline: "center" });
