// notificaciones.html: avisos de la cuenta, comunicados y qué avisos recibir.

const TIPOS_NOTIFICACION = {
  solicitud: { nombre: "Solicitudes en mis publicaciones", icono: "hand-helping" },
  respuesta: { nombre: "Respuestas a mis solicitudes", icono: "check" },
  mensaje: { nombre: "Mensajes nuevos", icono: "message-circle" },
  cambio: { nombre: "Cambios en lo que participo", icono: "repeat" },
  cancelacion: { nombre: "Cancelaciones", icono: "clock" },
  inscripcion: { nombre: "Inscripciones en actividades", icono: "calendar" },
  emprendimiento: { nombre: "Mis emprendimientos", icono: "store" },
  comunicado: { nombre: "Comunicados de la comunidad", icono: "megaphone" },
  moderacion: { nombre: "Moderación", icono: "shield" },
};

document.querySelectorAll("[data-icono]").forEach((lugar) => { lugar.innerHTML = Icono(lugar.dataset.icono); });

function Notificacion({ id, tipo, mensaje, enlace, leida_en: leida, creado_en: fecha }) {
  const contenido = `
    <span class="fila__icono">${Icono(TIPOS_NOTIFICACION[tipo].icono)}</span>
    <span class="fila__datos"><span>${texto(mensaje)}</span><small>${momentoLegible(fecha)}</small></span>`;
  return `<li class="fila${leida ? "" : " fila--nueva"}">
    ${enlace ? `<a class="fila__enlace" href="${texto(enlace)}" data-leer="${id}">${contenido}</a>` : `<div class="fila__enlace">${contenido}</div>`}
    ${leida ? "" : `<button class="enlace" type="button" data-leer="${id}">Marcar leída</button>`}
  </li>`;
}

async function mostrarNotificaciones() {
  const notificaciones = await Conexion.pedir(Conexion.tabla("notificaciones").select("*").order("creado_en", { ascending: false }).limit(100));
  mostrar("lista-notificaciones", notificaciones.length
    ? notificaciones.map(Notificacion).join("")
    : '<li class="sin-resultados"><p>No tenés notificaciones. Te avisamos acá cuando alguien responda.</p></li>');
  document.getElementById("marcar-todas").hidden = !notificaciones.some(({ leida_en: leida }) => !leida);
}

async function mostrarComunicados() {
  const comunicados = await pedirComunicados(20);
  mostrar("lista-comunicados", comunicados.length ? comunicados.map(Comunicado).join("") : '<li class="campo__ayuda">No hay comunicados por ahora.</li>');
}

async function mostrarPreferencias() {
  const preferencias = await Conexion.pedir(Conexion.tabla("preferencias_notificaciones").select("silenciadas").maybeSingle());
  const silenciadas = preferencias?.silenciadas || [];
  document.getElementById("preferencias").hidden = false;
  mostrar("campos-avisos", Object.entries(TIPOS_NOTIFICACION).filter(([tipo]) => tipo !== "moderacion").map(([tipo, { nombre }]) => `<label class="casilla">
    <input type="checkbox" name="${tipo}"${silenciadas.includes(tipo) ? "" : " checked"}><span>${nombre}</span></label>`).join(""));
}

// Sin id, marca todas.
async function marcarLeidas(id) {
  const cambio = Conexion.tabla("notificaciones").update({ leida_en: new Date().toISOString() }).is("leida_en", null);
  await Conexion.pedir(id ? cambio.eq("id", id) : cambio);
}

document.addEventListener("click", (evento) => {
  const { target } = evento;
  const enlace = target.closest("a[data-leer]");
  if (enlace) {
    if (evento.ctrlKey || evento.metaKey || evento.shiftKey) {
      marcarLeidas(enlace.dataset.leer).catch(() => {});
      return;
    }
    evento.preventDefault();
    marcarLeidas(enlace.dataset.leer).catch(() => {}).then(() => { location.href = enlace.href; });
    return;
  }
  const boton = target.closest("button[data-leer], #marcar-todas");
  if (!boton) return;
  ocupar(boton, async () => {
    await marcarLeidas(boton.dataset.leer);
    await mostrarNotificaciones();
    actualizarContadores();
  });
});

document.getElementById("form-avisos").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const formulario = evento.target;
  ocupar(formulario.querySelector('[type="submit"]'), async () => {
    const silenciadas = [...formulario.querySelectorAll("input:not(:checked)")].map(({ name }) => name);
    await Conexion.pedir(Conexion.tabla("preferencias_notificaciones").upsert({ silenciadas }, { onConflict: "usuario_id" }));
    mostrarAviso("Guardamos tus preferencias");
  }, formulario);
});

// #comunicados o #comunicado-id: se dibujan después de cargar la página.
function irAlComunicado() {
  if (/^#comunicado(s|-\d+)$/.test(location.hash)) (document.querySelector(location.hash) || document.getElementById("comunicados")).scrollIntoView();
}
window.addEventListener("hashchange", irAlComunicado);

intentar(async () => {
  await mostrarComunicados();
  if (hayIngreso()) await Promise.all([mostrarNotificaciones(), mostrarPreferencias()]);
  irAlComunicado();
});
