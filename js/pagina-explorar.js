// explorar.html: busca en las publicaciones de todos los módulos y en el
// directorio, y da acceso a todas las categorías.
//
// La búsqueda de publicaciones la hace la base, de a POR_PAGINA. La dirección
// guarda lo elegido: explorar.html?buscar=bici&en=clasificados

const POR_PAGINA = 20;
const EMPRENDIMIENTOS_A_LA_VISTA = 6;
const SECCION_EMPRENDIMIENTOS = { varios: "Emprendimientos", icono: "store", pagina: "emprendimientos.html" };
const SECCIONES = { ...MODULOS, emprendimientos: SECCION_EMPRENDIMIENTOS };
const CATEGORIAS_POR_MODULO = { ayuda: CATEGORIAS_AYUDA, clasificados: CATEGORIAS_CLASIFICADOS, actividades: CATEGORIAS_ACTIVIDADES };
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

function categoriaDe({ modulo, categoria }) {
  return CATEGORIAS_POR_MODULO[modulo]?.find(({ id }) => id === categoria);
}

// tipo: qué es. dato: lo que más importa de cada una.
const RESUMENES = {
  viajes: ({ tipo, fecha, hora, dias }) => ({
    tipo: tipo === "ofrece" ? "Ofrecen viaje" : "Necesitan traslado",
    dato: dias.length ? `Varios días, ${horaCorta(hora)} h` : `${fechaLegible(fecha)}, ${horaCorta(hora)} h`,
  }),
  ayuda: ({ tipo, resumen }) => ({ tipo: tipo === "ofrece" ? "Ofrecen ayuda" : "Necesitan ayuda", dato: texto(resumen) }),
  clasificados: (ficha) => ({ tipo: TIPOS_CLASIFICADO[ficha.tipo].nombre, dato: `<strong>${precioLegible(ficha)}</strong>` }),
  actividades: ({ tipo, fecha, hora, resumen }) => ({
    tipo: MODALIDADES[tipo].nombre,
    dato: fecha ? `${fechaLegible(fecha)}, ${horaCorta(hora)} h` : texto(resumen),
  }),
};

function Resultado({ enlace, icono, color, foto, tipo, titulo, dato, pie = "" }) {
  return `<li class="resultado">
    ${foto ? `<img class="resultado__foto" src="${texto(foto)}" alt="" width="96" height="96" loading="lazy">` : `<span class="resultado__foto tono-${color}">${Icono(icono)}</span>`}
    <div class="resultado__datos">
      <p class="resultado__tipo">${tipo}</p>
      <h3><a href="${texto(enlace)}">${texto(titulo)}</a></h3>
      <p class="resultado__dato">${dato}</p>
      ${pie ? `<small>${pie}</small>` : ""}
    </div>
  </li>`;
}

function ResultadoPublicacion(ficha) {
  const modulo = MODULOS[ficha.modulo];
  const categoria = categoriaDe(ficha);
  return Resultado({
    ...RESUMENES[ficha.modulo](ficha),
    enlace: enlacePublicacion(ficha.modulo, ficha.id),
    icono: categoria?.icono || modulo.icono,
    color: modulo.color,
    foto: ficha.foto && direccionFoto(fotoGuardada(ficha.foto), LADO_MINIATURA, LADO_MINIATURA),
    titulo: ficha.titulo,
    pie: [categoria?.nombre, ficha.zona && texto(ficha.zona), ficha.propia ? "Tu publicación" : publicadaLegible(ficha.publicada)].filter(Boolean).join(" · "),
  });
}

function ResultadoEmprendimiento(emprendimiento) {
  const categoria = buscarCategoria(emprendimiento.categoria);
  return Resultado({
    enlace: enlaceFicha(emprendimiento),
    icono: emprendimiento.icono || categoria.icono,
    color: categoria.color,
    foto: emprendimiento.portada && direccionFoto({ src: emprendimiento.portada }, LADO_MINIATURA, LADO_MINIATURA),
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
  document.getElementById("resultados").setAttribute("aria-busy", "true");
  const { fichas, hayMas } = await buscarPublicaciones(busqueda, en);
  if (pedido !== pedidoActual) return; // Se escribió algo más mientras tanto.
  mostradas = fichas.length;
  mostrar("resultados", fichas.map(ResultadoPublicacion).join("") || SinPublicaciones(busqueda, emprendimientos));
  document.getElementById("resultados").removeAttribute("aria-busy");
  document.getElementById("cantidad-explorar").textContent = hayMas ? `Más de ${POR_PAGINA}` : plural(mostradas, "publicación", "publicaciones");
  verMas.hidden = !hayMas;
}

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
