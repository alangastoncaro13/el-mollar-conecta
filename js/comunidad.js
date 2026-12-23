// Lo que comparten Viajes compartidos, Ayuda vecinal, Clasificados y Actividades:
// fechas, textos permitidos, imágenes y piezas de las publicaciones y sus formularios.

// Fecha y hora de Salta (UTC-3, sin horario de verano): "2026-01-31T08:30".
function ahoraEnSalta() {
  return new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

function sumarDias(fecha, dias) {
  const dia = new Date(`${fecha}T12:00:00Z`);
  dia.setUTCDate(dia.getUTCDate() + dias);
  return dia.toISOString().slice(0, 10);
}

// Busca datos personales que no deben quedar a la vista. Devuelve el motivo o "".
// Con patentes: false no las busca: se confunden con modelos de productos.
function datoPersonal(valor, { patentes = true } = {}) {
  const sinMedidas = valor
    .replace(/\ba las? \d{1,2}([:.]\d{2})?/gi, "")
    .replace(/\blote de (?:[^\s\d]+\s+)?\d+/gi, "")
    .replace(/\d+(?:[.,]\d+)?\s?(?:m2|m²|metros|mts?|cm)(?![a-z])/gi, "");
  if (/\S+@\S+\.\S+/.test(valor)) return "No escribas correos: quedarían a la vista de todos.";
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

// Las fotos propias son direcciones locales y no se pueden recortar.
function direccionFoto({ src }, ancho, alto) {
  return src.startsWith("https://images.unsplash.com/") ? `${src}?auto=format&fit=crop&q=65&w=${ancho}&h=${alto}` : src;
}

function CreditoFoto({ pagina, autor }) {
  return pagina
    ? `Foto ilustrativa: <a href="${texto(pagina)}" target="_blank" rel="noopener">${texto(autor)}, Unsplash</a>`
    : "Tu foto, solo visible en esta pestaña";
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

function fechaCorta(fecha) {
  return new Date(`${fecha}T12:00:00Z`).toLocaleDateString("es-AR", { day: "numeric", month: "long", timeZone: "UTC" });
}

function Estado({ nombre, tono }) {
  return `<span class="estado-viaje tono-${tono}">${nombre}</span>`;
}

function Dato(icono, contenido) {
  return contenido ? `<li>${Icono(icono)}<span>${contenido}</span></li>` : "";
}

function EtiquetaDemo({ propia }) {
  return `<p class="viaje__demo">${propia ? "Tu publicación de prueba" : "Ejemplo de publicación"}</p>`;
}

function BotonFlujo(accion, nombre, { solicitud = "", secundario = false, deshabilitado = false } = {}) {
  return `<button class="boton${secundario ? " boton--secundario" : ""}" type="button" data-flujo="${accion}"
    ${solicitud ? `data-solicitud="${texto(solicitud)}"` : ""}${deshabilitado ? " disabled" : ""}>${nombre}</button>`;
}

// Mensajes que recibirá cada parte cuando existan las notificaciones.
function AvisosFuturos(avisos) {
  if (!avisos.length) return "";
  return `<section class="ficha__bloque">
    <h2>Avisos</h2>
    <p class="campo__ayuda">Así se va a enterar cada parte. Hoy no se envía ninguno.</p>
    <ul class="avisos">${avisos.map(({ para, mensaje }) => `<li>${Icono("bell")}<span><strong>${para === "publica" ? "A quien publicó" : "A quien respondió"}:</strong> ${texto(mensaje)}</span></li>`).join("")}</ul>
  </section>`;
}

// motivos: lista de textos.
function Reporte(motivos) {
  return `<details class="reporte">
    <summary>${Icono("flag")}Reportar</summary>
    <form class="reporte__formulario">
      <div class="campo">
        <label for="reporte-sobre">¿Qué querés reportar?</label>
        <select id="reporte-sobre"><option>Esta publicación</option><option>A esta persona</option></select>
      </div>
      <div class="campo">
        <label for="reporte-motivo">Motivo</label>
        <select id="reporte-motivo">${motivos.map((motivo) => `<option>${motivo}</option>`).join("")}</select>
      </div>
      <button class="boton" type="submit" disabled>Envío todavía no habilitado</button>
    </form>
  </details>`;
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
