// explorar.html: busca en las publicaciones de todos los módulos y en el
// directorio, y da acceso a todas las categorías.
//
// La búsqueda de publicaciones la hace la base, de a POR_PAGINA. La dirección
// guarda lo elegido: explorar.html?buscar=bici&en=clasificados

const POR_PAGINA = 20;
const POR_GRUPO = 4;
const EMPRENDIMIENTOS_A_LA_VISTA = 6;
const SECCION_EMPRENDIMIENTOS = { varios: "Emprendimientos", icono: "store", pagina: "emprendimientos.html" };
const SECCIONES = { ...MODULOS, emprendimientos: SECCION_EMPRENDIMIENTOS };
const formularioExplorar = document.getElementById("form-explorar");
const secciones = document.getElementById("secciones-explorar");
const verMas = document.getElementById("ver-mas-resultados");
const parametros = new URLSearchParams(location.search);
let pedidoActual = 0;
let mostradas = 0;

if (ES_DEMO) location.replace("explorar.html"); // Acá no hay ejemplos.

document.querySelectorAll("[data-icono]").forEach((lugar) => { lugar.innerHTML = Icono(lugar.dataset.icono); });
mostrar("opciones-explorar", [["", { varios: "Todo", icono: "layout-grid" }], ...Object.entries(SECCIONES)]
  .map(([id, { varios, icono }]) => `<label><input type="radio" name="en" value="${id}"><span>${Icono(icono)}${varios}</span></label>`).join(""));
formularioExplorar.elements.buscar.value = parametros.get("buscar") || "";
const enPedido = Object.hasOwn(SECCIONES, parametros.get("en")) ? parametros.get("en") : "";
secciones.querySelector(`[value="${enPedido}"]`).checked = true;

function ResultadoEmprendimiento(emprendimiento) {
  const categoria = buscarCategoria(emprendimiento.categoria);
  return Resultado({
    enlace: enlaceFicha(emprendimiento),
    icono: emprendimiento.icono || categoria.icono,
    color: categoria.color,
    foto: emprendimiento.portada && !emprendimiento.portadaIlustrativa && direccionFoto({ src: emprendimiento.portada }, LADO_MINIATURA, LADO_MINIATURA),
    tipo: texto(categoria.nombre),
    titulo: emprendimiento.nombre,
    dato: texto(emprendimiento.resumen),
  });
}

function mostrarCategorias(en) {
  const grupos = {
    ayuda: CATEGORIAS_AYUDA,
    clasificados: CATEGORIAS_CLASIFICADOS,
    actividades: CATEGORIAS_ACTIVIDADES,
    emprendimientos: CATEGORIAS.filter(({ activa = true }) => activa),
  };
  mostrar("categorias-explorar", Object.entries(SECCIONES).filter(([modulo]) => !en || modulo === en).map(([modulo, { varios, pagina }]) => `<section class="categoria-explorar">
    <h3><a class="enlace" href="${pagina}">${varios}</a></h3>
    ${grupos[modulo] ? `<ul class="fichas-categoria">${grupos[modulo].map(({ id, nombre, icono }) => `<li><a href="${pagina}?categoria=${encodeURIComponent(id)}">${Icono(icono)}${texto(nombre)}</a></li>`).join("")}</ul>` : '<p class="campo__ayuda">Ofrecidos y pedidos, dentro y fuera del barrio.</p>'}
  </section>`).join(""));
}

// Quita el plural, como hace la base.
function sinPlural(busqueda) {
  return normalizar(busqueda).split(/\s+/).map((palabra) => (palabra.length > 4 ? palabra.replace(/(es|s)$/, "") : palabra)).join(" ");
}

function mostrarEmprendimientosEncontrados(busqueda, en) {
  const encontrados = !en || en === "emprendimientos" ? filtrarEmprendimientos({ busqueda: sinPlural(busqueda) }) : [];
  mostrar("resultados-emprendimientos", encontrados.slice(0, EMPRENDIMIENTOS_A_LA_VISTA).map(ResultadoEmprendimiento).join("")
    || '<li class="sin-resultados"><p>No encontramos emprendimientos con esa búsqueda.</p></li>');
  document.getElementById("seccion-emprendimientos").hidden = !encontrados.length && en !== "emprendimientos";
  return encontrados.length;
}

async function buscarPublicaciones(busqueda, en) {
  const fichas = await Conexion.llamar("explorar", { p_busqueda: busqueda, p_modulo: en || null, p_desde: mostradas });
  return { fichas: fichas.slice(0, POR_PAGINA), hayMas: fichas.length > POR_PAGINA };
}

function SinPublicaciones(busqueda, emprendimientos) {
  if (!busqueda) return '<li class="sin-resultados"><p>Todavía no hay publicaciones acá. La primera puede ser la tuya.</p><a class="boton" href="publicaciones.html#publicar">Publicar</a></li>';
  return `<li class="sin-resultados"><p>No encontramos publicaciones con “${texto(busqueda)}”.${emprendimientos ? " Mirá los emprendimientos de abajo." : " Probá con otra palabra o mirá las categorías."}</p></li>`;
}

// Al buscar en todo, los resultados van agrupados: unos pocos de cada módulo y
// el acceso al resto.
function GrupoResultados(modulo, { fichas, hayMas }) {
  const { varios, icono } = MODULOS[modulo];
  const cantidad = hayMas ? `Más de ${POR_PAGINA}` : plural(fichas.length, "resultado", "resultados");
  return `<section class="grupo-resultados" aria-labelledby="grupo-${modulo}">
    <div class="resumen-viajes"><h3 id="grupo-${modulo}">${Icono(icono)}${varios}</h3><p>${cantidad}</p></div>
    <ul class="resultados">${fichas.slice(0, POR_GRUPO).map(ResultadoPublicacion).join("")}</ul>
    ${fichas.length > POR_GRUPO ? `<button class="boton boton--secundario" type="button" data-ver-modulo="${modulo}">Ver todos en ${varios}</button>` : ""}
  </section>`;
}

async function buscarPorGrupo(busqueda) {
  const grupos = await Promise.all(Object.keys(MODULOS).map(async (modulo) => [modulo, await buscarPublicaciones(busqueda, modulo)]));
  return grupos.filter(([, { fichas }]) => fichas.length);
}

async function explorar() {
  const busqueda = formularioExplorar.elements.buscar.value.trim();
  const en = secciones.querySelector(":checked").value;
  const pedido = pedidoActual += 1;
  const direccion = new URLSearchParams();
  if (busqueda) direccion.set("buscar", busqueda);
  if (en) direccion.set("en", en);
  history.replaceState(null, "", direccion.size ? `?${direccion}` : location.pathname);

  mostrarCategorias(en);
  const emprendimientos = mostrarEmprendimientosEncontrados(busqueda, en);
  document.getElementById("ver-directorio").href = `emprendimientos.html${busqueda ? `?buscar=${encodeURIComponent(busqueda)}` : ""}`;
  document.getElementById("seccion-publicaciones").hidden = en === "emprendimientos";
  document.getElementById("titulo-resultados").textContent = busqueda ? "Resultados" : "Publicaciones recientes";
  if (en === "emprendimientos") return;

  mostradas = 0;
  const lista = document.getElementById("resultados");
  const porGrupo = document.getElementById("resultados-agrupados");
  lista.setAttribute("aria-busy", "true");
  const agrupar = Boolean(busqueda) && !en;
  const grupos = agrupar ? await buscarPorGrupo(busqueda) : [];
  const { fichas, hayMas } = agrupar ? { fichas: [], hayMas: false } : await buscarPublicaciones(busqueda, en);
  if (pedido !== pedidoActual) return; // Se escribió algo más mientras tanto.
  mostradas = fichas.length;
  porGrupo.innerHTML = grupos.map(([modulo, resultados]) => GrupoResultados(modulo, resultados)).join("");
  lista.innerHTML = fichas.map(ResultadoPublicacion).join("") || (grupos.length ? "" : SinPublicaciones(busqueda, emprendimientos));
  lista.removeAttribute("aria-busy");
  const total = grupos.reduce((suma, [, resultados]) => suma + resultados.fichas.length, mostradas);
  const masDe = hayMas || grupos.some(([, resultados]) => resultados.hayMas);
  document.getElementById("cantidad-explorar").textContent = `${masDe ? "Más de " : ""}${plural(total, "publicación", "publicaciones")}`;
  verMas.hidden = !hayMas;
}

document.getElementById("resultados-agrupados").addEventListener("click", ({ target }) => {
  const boton = target.closest("[data-ver-modulo]");
  if (!boton) return;
  const opcion = secciones.querySelector(`[value="${boton.dataset.verModulo}"]`);
  opcion.checked = true;
  opcion.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  intentar(explorar);
});

verMas.addEventListener("click", () => ocuparVerMas(async () => {
  const pedido = pedidoActual;
  const { fichas, hayMas } = await buscarPublicaciones(formularioExplorar.elements.buscar.value.trim(), secciones.querySelector(":checked").value);
  if (pedido !== pedidoActual) return;
  const lista = document.getElementById("resultados");
  lista.insertAdjacentHTML("beforeend", fichas.map(ResultadoPublicacion).join(""));
  lista.children[mostradas]?.querySelector("a").focus();
  mostradas += fichas.length;
  verMas.hidden = !hayMas;
  document.getElementById("cantidad-explorar").textContent = hayMas ? `Más de ${mostradas}` : plural(mostradas, "publicación", "publicaciones");
}));

async function ocuparVerMas(accion) {
  verMas.disabled = true;
  await accion().catch((error) => mostrarAviso(error.message));
  verMas.disabled = false;
}

let espera;
formularioExplorar.addEventListener("input", () => {
  clearTimeout(espera);
  espera = setTimeout(() => intentar(explorar), 350);
});
formularioExplorar.addEventListener("submit", (evento) => {
  evento.preventDefault();
  clearTimeout(espera);
  document.activeElement.blur();
  intentar(explorar);
});
secciones.addEventListener("change", () => intentar(explorar));

Directorio.cargar().then(() => intentar(explorar));
