// Piezas y acciones iguales en los cuatro módulos y en las fichas del
// directorio: escribir en privado, reportar, compartir, archivar y eliminar.
//
// Cada página define mostrarDetalle(), que se llama después de un cambio.

const MOTIVOS_REPORTE = {
  enganosa: "Publicación engañosa",
  spam: "Spam o publicación repetida",
  inapropiado: "Contenido inapropiado",
  estafa: "Posible estafa",
  acoso: "Acoso o maltrato",
  datos_personales: "Información personal expuesta",
  prohibido: "Producto o actividad no permitidos",
  otro: "Otro",
};

function atributosDestino({ publicacion, emprendimiento, conversacion, con }) {
  return Object.entries({ publicacion, emprendimiento, conversacion, con })
    .filter(([, valor]) => valor).map(([nombre, valor]) => `data-${nombre}="${texto(valor)}"`).join(" ");
}

// destino: { publicacion, con } o { emprendimiento }.
function Escribir({ id, etiqueta, ayuda = "", destino, principal }) {
  return `<details class="contactar">
    <summary class="boton${principal ? " boton--grande" : " boton--secundario"}">${Icono("message-circle")}${etiqueta}</summary>
    <form class="contactar__contenido" data-escribir ${atributosDestino(destino)}>
      ${Campo({ id, etiqueta: "Tu mensaje", ayuda, control: `<textarea id="${id}" name="texto" rows="3" maxlength="1000" required${ayuda ? ` aria-describedby="${id}-ayuda"` : ""}></textarea>` })}
      <p class="error-formulario" role="alert" hidden></p>
      <button class="boton" type="submit">Enviar en privado</button>
    </form>
  </details>`;
}

// sobre: lista de [valor, nombre]. Con uno solo no se pregunta.
function Reporte(destino, sobre = [["publicacion", "Esta publicación"], ["persona", "A esta persona"]]) {
  return `<details class="reporte">
    <summary>${Icono("flag")}Reportar</summary>
    <form class="reporte__formulario" data-reportar ${atributosDestino(destino)}>
      ${sobre.length > 1
    ? Campo({ id: "reporte-sobre", etiqueta: "¿Qué querés reportar?", control: `<select id="reporte-sobre" name="sobre">${opciones(sobre)}</select>` })
    : `<input type="hidden" name="sobre" value="${sobre[0][0]}">`}
      ${Campo({ id: "reporte-motivo", etiqueta: "Motivo", control: `<select id="reporte-motivo" name="motivo" required>${opciones([["", "Elegí un motivo"], ...Object.entries(MOTIVOS_REPORTE)])}</select>` })}
      ${Campo({ id: "reporte-detalle", etiqueta: "¿Qué pasó?", opcional: true, control: '<textarea id="reporte-detalle" name="detalle" rows="2" maxlength="500"></textarea>' })}
      <p class="campo__ayuda">Lo lee solo la administración. La otra persona no se entera de quién lo envió.</p>
      <p class="error-formulario" role="alert" hidden></p>
      <button class="boton" type="submit">Enviar reporte</button>
    </form>
  </details>`;
}

// Lo que solo ve quien publicó: medidas de la moderación y archivo.
function AvisosPropios({ propia, oculta, motivoOculta, cambiosPedidos, archivada }) {
  if (!propia) return "";
  const nota = (icono, contenido) => `<p class="nota">${Icono(icono)}<span>${contenido}</span></p>`;
  return `${oculta ? nota("lock", `<strong>La moderación la ocultó.</strong> Motivo: ${texto(motivoOculta)}`) : ""}
    ${cambiosPedidos ? nota("pencil", `<strong>Te pidieron cambios:</strong> ${texto(cambiosPedidos)}`) : ""}
    ${archivada ? nota("lock", "Está archivada: no aparece en el listado.") : ""}`;
}

function GestionPropia({ archivada, oculta }) {
  return `<div class="gestion">
    <button class="enlace" type="button" data-gestion="${archivada ? "desarchivar" : "archivar"}">${archivada ? "Sacar del archivo" : "Archivar"}</button>
    ${oculta ? "" : `<details class="eliminar">
      <summary>${Icono("trash-2")}Eliminar</summary>
      <p>Se borra con sus imágenes y solicitudes. No se puede deshacer.</p>
      <button class="boton" type="button" data-gestion="eliminar">Sí, eliminar</button>
    </details>`}
  </div>`;
}

// Una solicitud, vista por quien publicó. detalle: HTML con lo que pide.
function SolicitudRecibida({ id, nombre, autor, estado }, { publicacion, detalle, estados, acciones, nota = "", puedeQuitar = false, puedeEscribir = estado === "aceptada" }) {
  return `<li class="solicitud">
    <p><strong>${texto(nombre)}</strong>${detalle ? ` · ${detalle}` : ""}</p>
    ${Estado(estados[estado])}
    ${acciones ? `<div class="botones-viaje">${acciones}</div>` : ""}
    ${nota ? `<p class="campo__ayuda">${nota}</p>` : ""}
    ${puedeEscribir ? Escribir({ id: `mensaje-${id}`, etiqueta: "Escribirle", destino: { publicacion, con: autor } }) : ""}
    ${puedeQuitar && ["aceptada", "interesada"].includes(estado) ? `<details class="eliminar">
      <summary>Quitar<span class="solo-lector"> a ${texto(nombre)}</span></summary>
      <p>Deja de participar y le avisamos. Si querés explicarle el motivo, escribile antes.</p>
      <button class="boton" type="button" data-quitar-participante="${texto(id)}">Sí, quitar</button>
    </details>` : ""}
  </li>`;
}

// La parte de quien publicó: lo que recibió y lo que puede hacer.
function PartePropia({ publicacion, titulo, ayuda = "", vacio, solicitudes, acciones }) {
  return `<section class="coordinacion" aria-labelledby="titulo-coordinacion">
    <h2 id="titulo-coordinacion">${titulo}</h2>
    ${ayuda ? `<p class="campo__ayuda">${ayuda}</p>` : ""}
    ${solicitudes.length ? `<ul class="solicitudes">${solicitudes.join("")}</ul>` : `<p class="campo__ayuda">${vacio}</p>`}
    ${acciones ? `<div class="botones-viaje">${acciones}</div>` : ""}
    ${GestionPropia(publicacion)}
  </section>`;
}

// La parte de quien responde. mia: su última solicitud. responder: HTML para
// enviar una, si se puede.
function ParteAjena({ publicacion, titulo, mia, estados, cancelar, responder }) {
  const activa = mia && ["pendiente", "aceptada"].includes(mia.estado);
  if (!mia && !responder) return "";
  return `<section class="coordinacion" aria-labelledby="titulo-coordinacion">
    <div class="administrar__titulo"><h2 id="titulo-coordinacion">${titulo}</h2>${mia ? Estado(estados[mia.estado]) : ""}</div>
    ${mia?.estado === "pendiente" ? `<p class="campo__ayuda">Le avisamos a ${texto(publicacion.nombre)}. Te notificamos cuando responda.</p>` : ""}
    ${mia?.estado === "aceptada" ? '<p class="campo__ayuda">Ya pueden ponerse de acuerdo en privado.</p>' : ""}
    <div class="botones-viaje">
      ${mia?.estado === "aceptada" ? Escribir({ id: "mensaje-privado", etiqueta: `Escribirle a ${texto(publicacion.nombre)}`, destino: { publicacion: publicacion.id } }) : ""}
      ${activa && !publicacion.cierre ? BotonFlujo("cancelar-solicitud", cancelar, { solicitud: mia.id, secundario: true }) : ""}
    </div>
    ${activa ? "" : responder}
  </section>`;
}

function BotonCompartir() {
  return `<button class="boton boton--secundario" type="button" data-compartir>${Icono("share-2")}Compartir</button>`;
}

function EnlaceDemo(enlace) {
  return ES_DEMO ? "" : `<a class="enlace" href="${enlace}?demo">Ver cómo funciona, con ejemplos</a>`;
}

function PublicacionNoEncontrada(enlace, etiqueta) {
  return `<div class="sin-resultados"><h1>No encontramos esta publicación</h1>
    <p>Puede que ya no esté disponible o que el enlace esté incompleto.</p>
    <a class="boton" href="${enlace}">${etiqueta}</a></div>`;
}

// Acciones

// Deshabilita el botón mientras trabaja, para que no se envíe dos veces.
// Devuelve true si salió bien. Sin formulario, el error se muestra como aviso.
async function ocupar(boton, accion, formulario) {
  if (boton.disabled) return false;
  const error = formulario?.querySelector(".error-formulario");
  if (error) error.hidden = true;
  boton.disabled = true;
  boton.setAttribute("aria-busy", "true");
  try {
    await accion();
    return true;
  } catch (problema) {
    if (error) {
      error.textContent = problema.message;
      error.hidden = false;
    } else {
      mostrarAviso(problema.message);
    }
    return false;
  } finally {
    boton.disabled = false;
    boton.removeAttribute("aria-busy");
  }
}

async function compartir(titulo) {
  const nombre = `${titulo}${ES_DEMO ? " (ejemplo)" : ""}`;
  // text: WhatsApp lo pone delante del enlace, que solo muestra datos generales.
  const datos = { title: nombre, text: `${nombre}, en El Mollar Conecta`, url: location.href };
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

const GESTIONES = {
  archivar: [(id) => Publicaciones.archivar(id, true), "La archivamos"],
  desarchivar: [(id) => Publicaciones.archivar(id, false), "Volvió a tus publicaciones"],
  eliminar: [(id) => Publicaciones.eliminar(id), "Publicación eliminada"],
};

document.addEventListener("click", ({ target }) => {
  if (target.closest("[data-compartir]")) compartir(document.querySelector("[data-vista]:not([hidden]) h1, main h1").textContent.trim());
  const quitar = target.closest("[data-quitar-participante]");
  if (quitar) {
    ocupar(quitar, async () => {
      await Publicaciones.quitarParticipante(quitar.dataset.quitarParticipante);
      await mostrarDetalle();
      mostrarAviso("Ya no participa. Le avisamos");
    });
  }
  const boton = target.closest("[data-gestion]");
  if (!boton) return;
  const { gestion } = boton.dataset;
  const id = decodeURIComponent(location.hash.split("/")[1]);
  const [accion, mensaje] = GESTIONES[gestion];
  ocupar(boton, async () => {
    await accion(id);
    mostrarAviso(mensaje);
    if (gestion === "eliminar") location.hash = "lista";
    else await mostrarDetalle();
  });
});

document.addEventListener("submit", (evento) => {
  const formulario = evento.target;
  if (!formulario.matches("[data-escribir], [data-reportar]")) return;
  evento.preventDefault();
  const boton = formulario.querySelector('[type="submit"]');
  const { publicacion, emprendimiento, conversacion, con } = formulario.dataset;
  const datos = new FormData(formulario);
  ocupar(boton, async () => {
    if (formulario.matches("[data-escribir]")) {
      const id = await Publicaciones.escribir(datos.get("texto"), { publicacion, emprendimiento, con });
      location.href = `mensajes.html#conversacion/${id}`;
    } else {
      await Publicaciones.reportar(datos.get("sobre"), datos.get("motivo"), datos.get("detalle"), { publicacion, emprendimiento, conversacion });
      formulario.closest("details").outerHTML = `<p class="nota" role="status">${Icono("check")}<span><strong>Recibimos tu reporte.</strong> La administración lo va a revisar y te avisamos.</span></p>`;
    }
  }, formulario);
});

// La publicación abierta se pone al día sola: al volver a la página y cada
// minuto. No se toca si la persona está haciendo algo en ella.

const INTERVALO_DETALLE = 60000;

function detalleQuieto() {
  const vista = document.querySelector('[data-vista="publicacion"]:not([hidden]), [data-vista="actividad"]:not([hidden])');
  if (!vista || document.hidden || !navigator.onLine) return null;
  const enUso = vista.querySelector('details[open], [aria-busy], [data-foto][aria-pressed="true"]:not([data-foto="0"])')
    || document.activeElement.matches("input, select, textarea")
    || [...vista.querySelectorAll("textarea, input[type=number]")].some((campo) => campo.value !== campo.defaultValue);
  return enUso ? null : location.hash;
}

async function ponerAlDia() {
  const modulo = Object.keys(MODULOS).find((id) => location.pathname.endsWith(`/${MODULOS[id].pagina}`));
  const abierta = detalleQuieto();
  if (ES_DEMO || !modulo || !abierta) return;
  const cambio = await Publicaciones.cambioLaAbierta(modulo, decodeURIComponent(abierta.split("/")[1]));
  if (cambio && detalleQuieto() === abierta) await mostrarDetalle();
}

setInterval(() => ponerAlDia().catch(() => {}), INTERVALO_DETALLE);
document.addEventListener("visibilitychange", () => ponerAlDia().catch(() => {}));
