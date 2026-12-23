// Arma clasificados.html: vistas, filtros, formulario, detalle y gestión.
//
// Las vistas comparten una sola página para que las pruebas sigan en memoria al
// pasar de una a otra: #publicar, #editar/id, #publicacion/id, #guardados,
// #mis-clasificados y #condiciones.

const filtrosClasificados = document.getElementById("filtros-clasificados");
const formularioClasificado = document.getElementById("formulario-clasificado");
const detalleClasificado = document.getElementById("detalle-clasificado");
const TITULOS_CLASIFICADOS = {
  lista: "Clasificados",
  publicar: "Publicar un clasificado",
  editar: "Editar clasificado",
  publicacion: "Detalle del clasificado",
  guardados: "Clasificados guardados",
  "mis-clasificados": "Mis clasificados",
  condiciones: "Compras seguras y condiciones",
};
let idAbierto = null;
let idEnEdicion = "";
let fotosElegidas = [];

document.querySelectorAll("[data-icono]").forEach((lugar) => { lugar.innerHTML = Icono(lugar.dataset.icono); });
mostrar("campos-clasificado", CamposClasificado());
mostrar("categorias-clasificados", [{ id: "", nombre: "Todo", icono: "layout-grid" }, ...CATEGORIAS_CLASIFICADOS]
  .map(({ id, nombre, icono }) => `<label><input type="radio" name="categoria" value="${id}"${id ? "" : " checked"}><span>${Icono(icono)}${texto(nombre)}</span></label>`).join(""));
mostrar("filtro-tipo", opciones([["", "Todos"], ...Object.entries(TIPOS_CLASIFICADO).map(([id, { nombre }]) => [id, nombre])]));
mostrar("filtro-condicion", opciones([["", "Todos"], ...Object.entries(CONDICIONES_PRODUCTO).filter(([id]) => id !== "no-corresponde")]));
mostrar("filtro-dias", opciones([["", "Cualquiera"], ...Object.entries(PERIODOS_CLASIFICADOS)]));
mostrar("filtro-moneda", opciones([["", "Todas"], ...Object.entries(MONEDAS).map(([id, { nombre }]) => [id, nombre])]));

// clasificados.html?tipo=regalo o ?categoria=jardin abren el listado filtrado.
const parametros = new URLSearchParams(location.search);
if (Object.hasOwn(TIPOS_CLASIFICADO, parametros.get("tipo"))) filtrosClasificados.elements.tipo.value = parametros.get("tipo");
if (categoriaClasificado(parametros.get("categoria"))) filtrosClasificados.elements.categoria.value = parametros.get("categoria");

// Listado

async function mostrarListado() {
  const { orden, ...filtros } = Object.fromEntries(new FormData(filtrosClasificados));
  const { moneda, minimo, maximo } = filtros;
  const hayFiltros = Object.values(filtros).some((valor) => valor.trim());
  const comparaPrecios = Boolean(moneda) && Boolean(minimo || maximo || orden !== "recientes");
  const clasificados = await RepositorioClasificados.listar();
  const visibles = filtrarClasificados(clasificados, { ...filtros, orden });
  const enPanel = ["tipo", "condicion", "dias", "moneda", "minimo", "maximo"].filter((campo) => filtros[campo]).length;

  mostrar("lista-clasificados", visibles.length
    ? visibles.map(TarjetaClasificado).join("")
    : SinClasificados("No encontramos publicaciones con esa búsqueda.", '<button class="boton boton--secundario" type="button" data-limpiar-clasificados>Quitar filtros</button>'));
  document.getElementById("titulo-listado").textContent = hayFiltros || orden !== "recientes" ? "Resultados" : "Publicaciones recientes";
  document.getElementById("cantidad-clasificados").textContent = plural(visibles.length, "publicación", "publicaciones");
  document.getElementById("cantidad-filtros").textContent = enPanel ? ` (${enPanel})` : "";
  document.getElementById("limpiar-clasificados").hidden = !hayFiltros;
  const nota = document.getElementById("nota-precios");
  nota.hidden = !comparaPrecios;
  nota.textContent = comparaPrecios ? `Comparamos solo precios de venta en ${MONEDAS[moneda].enTexto}. No convertimos monedas.` : "";
  mostrarCantidades(clasificados);
}

function mostrarCantidades(clasificados) {
  const mostrarCantidad = (id, cantidad) => { document.getElementById(id).textContent = cantidad ? ` (${cantidad})` : ""; };
  mostrarCantidad("cantidad-guardados", clasificados.filter(({ guardado }) => guardado).length);
  mostrarCantidad("cantidad-propios", clasificados.filter(({ propia }) => propia).length);
}

// Comparar precios exige una moneda. Si falta, se elige pesos a la vista. Al
// cambiarla se borra el rango, que valía para la otra; al quitarla, también el
// orden por precio.
filtrosClasificados.addEventListener("input", ({ target }) => {
  const { moneda, minimo, maximo, orden } = filtrosClasificados.elements;
  if (target === moneda) {
    minimo.value = "";
    maximo.value = "";
    if (!moneda.value) orden.value = "recientes";
  } else if (!moneda.value && (minimo.value || maximo.value || orden.value !== "recientes")) {
    moneda.value = "ARS";
  }
  mostrarListado();
});
filtrosClasificados.addEventListener("submit", (evento) => {
  evento.preventDefault();
  document.activeElement.blur();
});

document.addEventListener("click", (evento) => {
  if (!evento.target.closest("[data-limpiar-clasificados]")) return;
  filtrosClasificados.reset();
  mostrarListado();
  document.getElementById("buscar-clasificados").focus();
});

// Favoritos y publicaciones propias

async function mostrarGuardados() {
  const guardados = (await RepositorioClasificados.listar()).filter(({ guardado }) => guardado);
  mostrar("lista-guardados", guardados.length
    ? guardados.map(TarjetaClasificado).join("")
    : SinClasificados("Todavía no guardaste publicaciones. Tocá el corazón de las que te interesen.", '<a class="boton" href="#lista">Ver clasificados</a>'));
}

async function mostrarPropios() {
  const propios = (await RepositorioClasificados.listar()).filter(({ propia }) => propia);
  propios.sort((a, b) => b.publicada.localeCompare(a.publicada));
  mostrar("lista-propios", propios.length
    ? propios.map(FilaPropia).join("")
    : SinClasificados("Todavía no publicaste nada."));
}

document.addEventListener("click", async (evento) => {
  const boton = evento.target.closest("[data-guardar]");
  if (!boton) return;
  const guardado = await RepositorioClasificados.alternarFavorito(boton.dataset.guardar);
  mostrarAviso(guardado ? "Guardado hasta que recargues la página" : "Lo quitaste de guardados");
  boton.setAttribute("aria-pressed", guardado);
  if (boton.closest("#lista-guardados")) {
    await mostrarGuardados();
    document.querySelector('[data-vista="guardados"] h1').focus();
  }
  mostrarCantidades(await RepositorioClasificados.listar());
});

// Formulario

function mostrarFotos(mensaje = "") {
  mostrar("fotos-elegidas", FotosElegidas(fotosElegidas));
  document.getElementById("mensaje-fotos").textContent = mensaje || (fotosElegidas.length ? `${fotosElegidas.length} de ${LIMITES_CLASIFICADOS.fotos} fotos` : "");
}

function reiniciarFormulario() {
  formularioClasificado.reset();
  idEnEdicion = "";
  fotosElegidas = [];
  mostrarFotos();
  mostrarError("");
}

function mostrarError(mensaje) {
  const error = document.getElementById("error-clasificado");
  error.textContent = mensaje;
  error.hidden = !mensaje;
}

document.getElementById("clasificado-fotos").addEventListener("change", ({ target }) => {
  const archivos = [...target.files];
  const validos = archivos.filter((archivo) => !errorDeImagen(archivo));
  const lugares = LIMITES_CLASIFICADOS.fotos - fotosElegidas.length;
  const mensajes = archivos.map(errorDeImagen).filter(Boolean);
  if (validos.length > lugares) mensajes.push(`Podés sumar hasta ${LIMITES_CLASIFICADOS.fotos} fotos. Las demás no se agregaron.`);
  fotosElegidas.push(...validos.slice(0, lugares).map((archivo) => ({ src: URL.createObjectURL(archivo) })));
  target.value = "";
  mostrarFotos([...new Set(mensajes)].join(" "));
});

document.getElementById("fotos-elegidas").addEventListener("click", ({ target }) => {
  const quitar = target.closest("[data-quitar-foto]");
  const principal = target.closest("[data-foto-principal]");
  if (!quitar && !principal) return;
  const [foto] = fotosElegidas.splice(Number(quitar ? quitar.dataset.quitarFoto : principal.dataset.fotoPrincipal), 1);
  if (principal) fotosElegidas.unshift(foto);
  mostrarFotos();
  document.getElementById("clasificado-fotos").focus();
});

formularioClasificado.addEventListener("input", () => {
  [...formularioClasificado.elements].forEach((control) => control.setCustomValidity?.(""));
  mostrarError("");
  actualizarCondicionales(formularioClasificado);
});

formularioClasificado.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  if (!validarClasificado(formularioClasificado)) return;
  const datos = leerClasificado(formularioClasificado, fotosElegidas);
  try {
    let id = idEnEdicion;
    if (id) await RepositorioClasificados.editar(id, datos);
    else ({ id } = await RepositorioClasificados.publicar(datos));
    reiniciarFormulario();
    location.hash = `publicacion/${id}`;
  } catch (error) {
    mostrarError(error.message);
  }
});

// Al volver de las condiciones, lo escrito sigue en el formulario.
async function prepararFormulario(id) {
  if (id !== idEnEdicion) {
    reiniciarFormulario();
    const clasificado = id && await RepositorioClasificados.obtener(id);
    if (clasificado?.propia) {
      idEnEdicion = id;
      fotosElegidas = clasificado.fotos;
      completarFormulario(formularioClasificado, clasificado);
      mostrarFotos();
    }
  }
  actualizarCondicionales(formularioClasificado);
  document.getElementById("titulo-formulario").textContent = idEnEdicion ? "Editar clasificado" : "Publicar un clasificado";
  document.getElementById("enviar-clasificado").textContent = idEnEdicion ? "Guardar cambios de prueba" : "Probar publicación";
}

// Detalle y gestión

async function mostrarDetalle() {
  const clasificado = await RepositorioClasificados.obtener(idAbierto);
  const disponible = clasificado && (clasificado.propia || estadoDeClasificado(clasificado) !== "pausado");
  detalleClasificado.innerHTML = disponible
    ? DetalleClasificado(clasificado)
    : `<div class="sin-resultados"><h1>No encontramos esta publicación</h1>
       <p>Las publicaciones de prueba se borran al recargar la página.</p>
       <a class="boton" href="#lista">Ver clasificados</a></div>`;
}

async function compartir() {
  const { titulo, propia } = await RepositorioClasificados.obtener(idAbierto);
  if (propia) {
    mostrarAviso("Es una prueba: solo se ve en esta pestaña y no se puede compartir");
    return;
  }
  const datos = { title: `${titulo} (ejemplo)`, text: "Publicación de ejemplo en Clasificados, El Mollar Conecta", url: location.href };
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

async function elegirFoto(boton) {
  const { fotos, titulo } = await RepositorioClasificados.obtener(idAbierto);
  const i = Number(boton.dataset.foto);
  const principal = document.getElementById("foto-principal");
  principal.src = direccionFoto(fotos[i], 1000, 1000);
  principal.alt = `Foto ${i + 1} de ${fotos.length}: ${titulo}`;
  mostrar("credito-foto", CreditoFoto(fotos[i]));
  detalleClasificado.querySelectorAll("[data-foto]").forEach((otro) => otro.setAttribute("aria-pressed", otro === boton));
}

// Hace el cambio, vuelve a dibujar el detalle y lo anuncia.
async function administrar(cambio, mensaje) {
  try {
    await cambio();
    await mostrarDetalle();
    mostrarAviso(mensaje);
    const titulo = document.getElementById("titulo-administrar");
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
  } catch (error) {
    mostrarAviso(error.message);
  }
}

detalleClasificado.addEventListener("click", async ({ target }) => {
  const foto = target.closest("[data-foto]");
  const flujo = target.closest("[data-flujo]")?.dataset.flujo;
  if (foto) await elegirFoto(foto);
  if (target.closest("[data-compartir]")) await compartir();
  if (flujo === "eliminar") {
    await RepositorioClasificados.eliminar(idAbierto);
    location.hash = "mis-clasificados";
    mostrarAviso("Publicación eliminada");
  } else if (flujo) {
    await administrar(() => RepositorioClasificados.cambiarEstado(idAbierto, flujo), `Estado: ${ESTADOS_CLASIFICADO[flujo].nombre}`);
  }
});

detalleClasificado.addEventListener("submit", (evento) => {
  evento.preventDefault();
  if (!evento.target.matches("[data-precio-rapido]")) return;
  const { precio, precioMoneda } = evento.target.elements;
  administrar(() => RepositorioClasificados.cambiarPrecio(idAbierto, { precio: Number(precio.value), moneda: precioMoneda.value }), "Precio actualizado");
});

// Vistas

async function mostrarVista(alNavegar) {
  const [pedida, dato = ""] = location.hash.slice(1).split("/");
  const vista = Object.hasOwn(TITULOS_CLASIFICADOS, pedida) ? pedida : "lista";
  const seccion = vista === "editar" ? "publicar" : vista;

  if (idEnEdicion && !["publicar", "editar", "condiciones"].includes(vista)) reiniciarFormulario();
  if (vista === "lista") await mostrarListado();
  if (vista === "guardados") await mostrarGuardados();
  if (vista === "mis-clasificados") await mostrarPropios();
  if (seccion === "publicar") await prepararFormulario(vista === "editar" ? decodeURIComponent(dato) : "");
  if (vista === "publicacion") {
    idAbierto = decodeURIComponent(dato);
    await mostrarDetalle();
  }

  document.querySelectorAll("[data-vista]").forEach((bloque) => { bloque.hidden = bloque.dataset.vista !== seccion; });
  document.title = `${TITULOS_CLASIFICADOS[vista]} | El Mollar Conecta`;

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
  mostrarVista(true);
});
mostrarVista(false);
