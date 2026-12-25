// Lo que comparten Viajes compartidos, Ayuda vecinal, Clasificados y Actividades:
// fechas, textos permitidos, imágenes y piezas de las publicaciones y sus formularios.
// Las acciones sobre la base de datos están en js/publicaciones.js y js/coordinacion.js.

// Fecha y hora de Salta (UTC-3, sin horario de verano): "2026-01-31T08:30".
function ahoraEnSalta() {
  return new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

function sumarDias(fecha, dias) {
  const dia = new Date(`${fecha}T12:00:00Z`);
  dia.setUTCDate(dia.getUTCDate() + dias);
  return dia.toISOString().slice(0, 10);
}

// 0 es domingo.
function diaDeLaSemana(fecha) {
  return new Date(`${fecha}T12:00:00Z`).getUTCDay();
}

// Las mismas señales que controla la base (privado.tiene_direccion_web). Las
// terminaciones que se confunden con palabras ("de roble.Es linda") solo cuentan en
// minúscula o seguidas de una barra.
function tieneDireccionWeb(valor) {
  return /https?:|(^|[^a-z0-9])www\s?\.|(^|[^a-z0-9])punto com($|[^a-z0-9áéíóúüñ])/i.test(valor)
    || /[a-z0-9áéíóúüñ-]\.(com|net|org|ar|xyz)($|[^a-z0-9áéíóúüñ])/i.test(valor)
    || /[A-Za-z0-9áéíóúüñ-]\.(app|online|shop|store|site|link|click)($|[^A-Za-z0-9áéíóúüñ])/.test(valor)
    || /[a-z0-9áéíóúüñ-]\.(me|ly|gl|gg|io|co|cc|be|es|info|top|club|live|app|online|shop|store|site|link|click)\/[^\s]/i.test(valor);
}

// Busca datos personales y direcciones web, que no deben quedar a la vista. Devuelve el motivo o "".
// Con patentes: false no las busca: se confunden con modelos de productos.
function datoPersonal(valor, { patentes = true } = {}) {
  const sinMedidas = valor
    .replace(/\ba las? \d{1,2}([:.]\d{2})?/gi, "")
    .replace(/\blote de (?:[^\s\d]+\s+)?\d+/gi, "")
    .replace(/\d+(?:[.,]\d+)?\s?(?:m2|m²|metros|mts?|cm)(?![a-z])/gi, "");
  if (/\S+@\S+\.\S+/.test(valor)) return "No escribas correos: quedarían a la vista de todos.";
  if (tieneDireccionWeb(valor)) return "No escribas direcciones de páginas web: pueden usarse para engañar.";
  if (/(?:\d[\s.\-()]*){7,}/.test(valor)) return "No escribas teléfonos ni documentos: quedarían a la vista de todos.";
  if (patentes && (/\b[a-z]{2}\d{3}[a-z]{2}\b|\b[a-z]{3}\d{3}\b/i.test(valor) || /\b[A-Z]{2}[ -]\d{3}[ -][A-Z]{2}\b|\b[A-Z]{3}[ -]\d{3}\b/.test(valor))) {
    return "No escribas patentes: quedarían a la vista de todos.";
  }
  if (/\b(calle|avenida|av|pasaje|manzana|mza|mz|lote)\b\.?\s+(?:[^\s\d,;]+\s+){0,3}\d/i.test(sinMedidas)) {
    return "No escribas domicilios exactos: alcanza con la localidad o la zona.";
  }
  return "";
}

// En los espacios de colaboración tampoco van precios.
function datoNoPermitido(valor) {
  const motivo = datoPersonal(valor);
  if (motivo) return motivo;
  if (/\$\s?\d|\d\s?pesos\b/i.test(valor)) return "No pongas precios ni tarifas: es colaboración entre vecinos.";
  return "";
}

const TIPOS_IMAGEN = ["image/jpeg", "image/png", "image/webp"];
const PESO_MAXIMO_IMAGEN = 5 * 1024 * 1024;

function errorDeImagen(archivo) {
  if (!archivo) return "";
  if (!TIPOS_IMAGEN.includes(archivo.type)) return "Elegí una imagen JPG, PNG o WebP.";
  return archivo.size > PESO_MAXIMO_IMAGEN ? "La imagen pesa más de 5 MB." : "";
}

// Las del sitio tienen dos tamaños y las de Unsplash, el que se pida. Las
// recién elegidas todavía están en el dispositivo.
function direccionFoto({ src }, ancho, alto) {
  if (src.startsWith("https://images.unsplash.com/")) return `${src}?auto=format&fit=crop&q=65&w=${ancho}&h=${alto}`;
  return src.startsWith("https://") && ancho <= LADO_MINIATURA ? src.replace(/\.jpg$/, "-m.jpg") : src;
}

// Solo los ejemplos de la demostración llevan crédito.
function CreditoFoto({ pagina, autor }) {
  return pagina ? `Foto ilustrativa: <a href="${texto(pagina)}" target="_blank" rel="noopener">${texto(autor)}, Unsplash</a>` : "";
}

function plural(cantidad, uno, varios) {
  return `${cantidad} ${cantidad === 1 ? uno : varios}`;
}

function fechaLegible(fecha) {
  const hoy = ahoraEnSalta().slice(0, 10);
  const dia = new Date(`${fecha}T12:00:00Z`)
    .toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  if (fecha === hoy) return `Hoy, ${dia}`;
  if (fecha === sumarDias(hoy, 1)) return `Mañana, ${dia}`;
  return dia.charAt(0).toUpperCase() + dia.slice(1);
}

function publicadaLegible(fecha) {
  const hoy = ahoraEnSalta().slice(0, 10);
  if (fecha === hoy) return "Publicado hoy";
  if (fecha === sumarDias(hoy, -1)) return "Publicado ayer";
  return `Publicado el ${fechaCorta(fecha)}`;
}

// Momento exacto que devuelve la base: "Hoy, 14:30" o "3 de enero, 14:30".
function momentoLegible(momento) {
  const local = new Date(new Date(momento) - 3 * 60 * 60 * 1000).toISOString();
  const fecha = local.slice(0, 10);
  const hoy = ahoraEnSalta().slice(0, 10);
  const dia = { [hoy]: "Hoy", [sumarDias(hoy, -1)]: "Ayer" }[fecha] || fechaCorta(fecha);
  return `${dia}, ${local.slice(11, 16)}`;
}

function fechaCorta(fecha) {
  return new Date(`${fecha}T12:00:00Z`).toLocaleDateString("es-AR", { day: "numeric", month: "long", timeZone: "UTC" });
}

function Estado({ nombre, tono }) {
  return `<span class="estado-viaje tono-${tono}">${nombre}</span>`;
}

function Dato(icono, contenido) {
  return contenido ? `<li>${Icono(icono)}<span>${contenido}</span></li>` : "";
}

// Distingue las propias y, en la demostración, los ejemplos.
function EtiquetaPublicacion({ propia }) {
  if (ES_DEMO) return '<p class="viaje__demo">Ejemplo</p>';
  return `<p class="viaje__demo">${propia ? "Tu publicación" : ""}</p>`;
}

function BotonFlujo(accion, nombre, { solicitud = "", secundario = false, deshabilitado = false } = {}) {
  return `<button class="boton${secundario ? " boton--secundario" : ""}" type="button" data-flujo="${accion}"
    ${solicitud ? `data-solicitud="${texto(solicitud)}"` : ""}${deshabilitado ? " disabled" : ""}>${nombre}</button>`;
}

function opciones(lista, elegida) {
  return lista.map(([valor, nombre]) => `<option value="${texto(valor)}"${valor === elegida ? " selected" : ""}>${texto(nombre)}</option>`).join("");
}

function Opcion({ nombre, valor, etiqueta, elegida }) {
  return `<label class="casilla casilla--opcion">
    <input type="radio" name="${nombre}" value="${valor}"${elegida ? " checked" : ""}><span>${etiqueta}</span>
  </label>`;
}

function GrupoOpciones(titulo, nombre, lista) {
  return `<fieldset><legend>${titulo}</legend><div class="opciones">
    ${lista.map(([valor, etiqueta], i) => Opcion({ nombre, valor, etiqueta, elegida: i === 0 })).join("")}
  </div></fieldset>`;
}

// Muestra los campos que dependen de otros: data-si="campo=valor". Se aceptan
// varios valores ("campo=uno|dos") y varias condiciones ("campo=uno&otro=dos").
// Los ocultos se deshabilitan, así no se validan ni se leen.
function actualizarCondicionales(formulario) {
  formulario.querySelectorAll("[data-si]").forEach((bloque) => {
    const visible = bloque.dataset.si.split("&").every((condicion) => {
      const [campo, valores] = condicion.split("=");
      return valores.split("|").includes(formulario.elements[campo].value);
    });
    bloque.hidden = !visible;
    bloque.querySelectorAll("input, select, textarea").forEach((control) => { control.disabled = !visible; });
  });
}

// Muestra una lista larga de a CANTIDAD_POR_PARTE. Lo oculto no carga sus fotos.
const CANTIDAD_POR_PARTE = 24;
function mostrarPorPartes(lista) {
  lista.parentElement.querySelector(".ver-mas")?.remove();
  const ocultos = [...lista.children].slice(CANTIDAD_POR_PARTE);
  if (!ocultos.length) return;
  ocultos.forEach((elemento) => { elemento.hidden = true; });
  lista.insertAdjacentHTML("afterend", '<button class="boton boton--secundario ver-mas" type="button">Ver más</button>');
  const boton = lista.nextElementSibling;
  boton.addEventListener("click", () => {
    ocultos.splice(0, CANTIDAD_POR_PARTE).forEach((elemento, i) => {
      elemento.hidden = false;
      if (!i) elemento.querySelector("a, button")?.focus();
    });
    if (!ocultos.length) boton.remove();
  });
}

// Motivos para escribirle a la administración (contacto.html y el panel).
const TEMAS_CONSULTA = {
  uso: "Cómo usar el sitio",
  error: "Algo no funciona",
  sugerencia: "Sugerencia",
  cuenta: "Mi cuenta o una medida de moderación",
  datos: "Mis datos personales",
};

const TIPOS_COMUNICADO = {
  servicios: "Corte de servicio",
  circulacion: "Circulación",
  comunidad: "Aviso comunitario",
  novedades: "Novedad",
  actividades: "Actividad especial",
  informacion: "Información",
};

function Comunicado({ id, tipo, titulo, cuerpo, publica_en: fecha }) {
  return `<li class="comunicado" id="comunicado-${id}">
    <p class="comunicado__tipo">${TIPOS_COMUNICADO[tipo]}</p>
    <h3>${texto(titulo)}</h3>
    <p class="comunicado__cuerpo">${texto(cuerpo)}</p>
    <small>Administración de El Mollar Conecta · ${momentoLegible(fecha)}. No es un aviso oficial del barrio ni de una autoridad.</small>
  </li>`;
}

function pedirComunicados(cantidad) {
  return Conexion.pedir(Conexion.tabla("comunicados").select("id, tipo, titulo, cuerpo, publica_en").order("publica_en", { ascending: false }).limit(cantidad));
}

// Dibuja una vista y, si falla la conexión, lo dice y deja reintentar.
async function intentar(dibujar) {
  document.getElementById("problema")?.remove();
  try {
    await dibujar();
  } catch (error) {
    console.error(error);
    document.querySelector("main").insertAdjacentHTML("afterbegin", `<div class="sin-resultados" id="problema" role="alert">
      <p>${texto(error.message)}</p>
      <button class="boton" type="button">Probar otra vez</button>
    </div>`);
    document.querySelector("#problema button").addEventListener("click", () => intentar(dibujar));
  }
}
