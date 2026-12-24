// mensajes.html: la bandeja, #conversacion/id y #bloqueados.
//
// Mientras una conversación está abierta y a la vista se buscan mensajes nuevos
// cada INTERVALO_MENSAJES.

const INTERVALO_MENSAJES = 15000;
const formularioMensaje = document.getElementById("form-mensaje");
const listaMensajes = document.getElementById("lista-mensajes");
let conversacion = null;
let ultimoMensaje = 0;

document.querySelectorAll("[data-icono]").forEach((lugar) => { lugar.innerHTML = Icono(lugar.dataset.icono); });

const PAGINAS_MODULO = { viajes: "viajes.html#publicacion/", ayuda: "ayuda.html#publicacion/", clasificados: "clasificados.html#publicacion/", actividades: "actividades.html#actividad/" };

function FilaConversacion({ id, asunto, con, ultimo, ultimo_en: fecha, pendientes }) {
  return `<li class="fila${pendientes ? " fila--nueva" : ""}">
    <a class="fila__enlace" href="#conversacion/${id}">
      <span class="fila__icono">${Icono("message-circle")}</span>
      <span class="fila__datos">
        <strong>${texto(con)}</strong>
        <span>${texto(asunto)}</span>
        <small>${texto(ultimo || "")}</small>
        <small>${momentoLegible(fecha)}</small>
      </span>
      ${pendientes ? `<span class="contador">${pendientes}<span class="solo-lector"> sin leer</span></span>` : ""}
    </a>
  </li>`;
}

function Mensaje({ texto: contenido, propio, nombre, creado_en: fecha }) {
  return `<li class="mensaje${propio ? " mensaje--propio" : ""}">
    <span class="solo-lector">${propio ? "Vos" : texto(nombre || "Cuenta eliminada")}:</span>
    <p>${texto(contenido)}</p>
    <small>${momentoLegible(fecha)}</small>
  </li>`;
}

async function mostrarBandeja() {
  const conversaciones = await Conexion.llamar("mis_conversaciones");
  mostrar("lista-conversaciones", conversaciones.length
    ? conversaciones.map(FilaConversacion).join("")
    : '<li class="sin-resultados"><p>No tenés conversaciones. Empiezan desde una publicación, cuando consultás o te aceptan una solicitud.</p></li>');
}

function EncabezadoConversacion({ asunto, con, modulo, publicacion_id: publicacion, emprendimiento_id: emprendimiento, bloqueada, personas, id }) {
  const enlace = publicacion ? `${PAGINAS_MODULO[modulo]}${publicacion}` : (emprendimiento && `emprendimiento.html?id=${encodeURIComponent(emprendimiento)}`);
  return `<h1>${texto(con)}</h1>
    <p>${enlace ? `<a class="enlace" href="${texto(enlace)}">${texto(asunto)}</a>` : `${texto(asunto)} <span class="campo__ayuda">(ya no está publicado)</span>`}</p>
    ${personas.length ? `<div class="conversacion__acciones">
      <button class="enlace" type="button" data-bloquear="${!bloqueada}">${bloqueada ? "Desbloquear" : "Bloquear"}</button>
      ${Reporte({ conversacion: id }, [["conversacion", "Esta conversación"], ["persona", "A esta persona"]])}
    </div>` : ""}`;
}

// Agrega solo lo nuevo, para no mover lo que se está leyendo.
async function traerMensajes() {
  const { id } = conversacion;
  const mensajes = await Conexion.llamar("mensajes_de", { p_conversacion: id });
  if (conversacion?.id !== id) return;
  const nuevos = mensajes.filter((mensaje) => mensaje.id > ultimoMensaje);
  if (!nuevos.length) return;
  if (!ultimoMensaje) document.getElementById("mensajes-anteriores").hidden = mensajes.length < 100;
  listaMensajes.insertAdjacentHTML("beforeend", nuevos.map(Mensaje).join(""));
  listaMensajes.dataset.primero ||= mensajes[0].id;
  ultimoMensaje = mensajes.at(-1).id;
  listaMensajes.lastElementChild.scrollIntoView({ block: "nearest" });
  actualizarContadores();
}

async function abrirConversacion(id) {
  conversacion = null;
  ultimoMensaje = 0;
  listaMensajes.innerHTML = "";
  delete listaMensajes.dataset.primero;
  document.getElementById("mensajes-anteriores").hidden = true;
  const [encontrada] = /^[0-9a-f-]{36}$/.test(id) ? await Conexion.llamar("mis_conversaciones", { p_id: id }) : [];
  if (!encontrada) {
    mostrar("datos-conversacion", "<h1>No encontramos esta conversación</h1>");
    formularioMensaje.hidden = true;
    return;
  }
  conversacion = encontrada;
  mostrar("datos-conversacion", EncabezadoConversacion(conversacion));
  const motivo = document.getElementById("motivo-cerrada");
  motivo.textContent = conversacion.personas.length ? "Esta conversación está bloqueada: no se pueden enviar mensajes." : "La otra persona ya no tiene cuenta.";
  motivo.hidden = !conversacion.bloqueada && conversacion.personas.length > 0;
  formularioMensaje.hidden = !motivo.hidden;
  await traerMensajes();
}

async function mostrarBloqueados() {
  const bloqueos = await Conexion.pedir(Conexion.tabla("bloqueos").select("bloqueado_id").order("creado_en"));
  const personas = bloqueos.length ? await Conexion.llamar("perfiles_visibles", { ids: bloqueos.map(({ bloqueado_id: id }) => id) }) : [];
  mostrar("lista-bloqueados", personas.length
    ? personas.map(({ id, nombre_visible: nombre, inicial_apellido: inicial }) => `<li class="fila"><div class="fila__datos"><strong>${texto(nombre)}${inicial ? ` ${texto(inicial)}.` : ""}</strong></div>
      <button class="enlace" type="button" data-desbloquear="${id}">Desbloquear</button></li>`).join("")
    : '<li class="campo__ayuda">No bloqueaste a nadie.</li>');
}

document.getElementById("mensajes-anteriores").addEventListener("click", ({ currentTarget }) => ocupar(currentTarget, async () => {
  const anteriores = await Conexion.llamar("mensajes_de", { p_conversacion: conversacion.id, p_antes: Number(listaMensajes.dataset.primero) });
  listaMensajes.insertAdjacentHTML("afterbegin", anteriores.map(Mensaje).join(""));
  if (anteriores.length) listaMensajes.dataset.primero = anteriores[0].id;
  currentTarget.hidden = anteriores.length < 100;
}));

formularioMensaje.addEventListener("submit", (evento) => {
  evento.preventDefault();
  ocupar(formularioMensaje.querySelector('[type="submit"]'), async () => {
    const { texto: campo } = formularioMensaje.elements;
    if (!campo.value.trim()) return;
    await Conexion.llamar("enviar_mensaje", { p_conversacion: conversacion.id, p_texto: campo.value });
    campo.value = "";
    await traerMensajes();
    campo.focus();
  }, formularioMensaje);
});
// Enter envía y Mayúsculas + Enter baja de línea, salvo en pantallas táctiles.
formularioMensaje.elements.texto.addEventListener("keydown", (evento) => {
  if (evento.key !== "Enter" || evento.shiftKey || evento.isComposing || matchMedia("(pointer: coarse)").matches) return;
  evento.preventDefault();
  formularioMensaje.requestSubmit();
});

document.addEventListener("click", ({ target }) => {
  const bloquear = target.closest("[data-bloquear]");
  const desbloquear = target.closest("[data-desbloquear]");
  if (bloquear) {
    ocupar(bloquear, async () => {
      const bloqueos = Conexion.tabla("bloqueos");
      const { personas, id } = conversacion;
      if (bloquear.dataset.bloquear === "true") {
        await Conexion.pedir(bloqueos.upsert(personas.map((persona) => ({ bloqueado_id: persona })), { onConflict: "usuario_id,bloqueado_id", ignoreDuplicates: true }));
        mostrarAviso("Bloqueo guardado: no van a poder escribirse");
      } else {
        await Conexion.pedir(bloqueos.delete().in("bloqueado_id", personas));
        mostrarAviso("Ya pueden escribirse otra vez");
      }
      await abrirConversacion(id);
    });
  }
  if (desbloquear) {
    ocupar(desbloquear, async () => {
      await Conexion.pedir(Conexion.tabla("bloqueos").delete().eq("bloqueado_id", desbloquear.dataset.desbloquear));
      await mostrarBloqueados();
    });
  }
});

async function mostrarVista(alNavegar) {
  const [pedida, dato = ""] = location.hash.slice(1).split("/");
  const vista = ["conversacion", "bloqueados"].includes(pedida) ? pedida : "bandeja";
  if (!hayIngreso()) return;
  if (vista !== "conversacion") conversacion = null;
  if (vista === "bandeja") await mostrarBandeja();
  if (vista === "bloqueados") await mostrarBloqueados();
  document.querySelectorAll("[data-vista]").forEach((seccion) => { seccion.hidden = seccion.dataset.vista !== vista; });
  if (vista === "conversacion") await abrirConversacion(dato);
  if (alNavegar && vista !== "conversacion") {
    const titulo = document.querySelector(`[data-vista="${vista}"] h1`);
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

setInterval(() => { if (conversacion && !document.hidden) traerMensajes().catch(() => {}); }, INTERVALO_MENSAJES);
window.addEventListener("hashchange", () => intentar(() => mostrarVista(true)));
intentar(() => mostrarVista(false));
