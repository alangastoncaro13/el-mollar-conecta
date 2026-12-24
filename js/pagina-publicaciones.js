// publicaciones.html: todo lo que publicó la persona, y #publicar para elegir
// qué publicar.

const MODULOS = {
  viajes: { nombre: "Viaje", icono: "car-front", color: "oliva", pagina: "viajes.html", detalle: "publicacion" },
  ayuda: { nombre: "Ayuda vecinal", icono: "handshake", color: "verde", pagina: "ayuda.html", detalle: "publicacion" },
  clasificados: { nombre: "Clasificado", icono: "tag", color: "salvia", pagina: "clasificados.html", detalle: "publicacion" },
  actividades: { nombre: "Actividad", icono: "calendar", color: "marron", pagina: "actividades.html", detalle: "actividad" },
};

const OPCIONES_PUBLICAR = [
  { nombre: "Ofrecer un viaje", detalle: "Tenés lugar en el auto", icono: "car-front", color: "oliva", enlace: "viajes.html#ofrecer" },
  { nombre: "Pedir un viaje", detalle: "Necesitás que te lleven", icono: "map-pin", color: "oliva", enlace: "viajes.html#solicitar" },
  { nombre: "Pedir ayuda", detalle: "Un mandado, una herramienta, una mano", icono: "hand-helping", color: "verde", enlace: "ayuda.html#publicar/necesita" },
  { nombre: "Ofrecer ayuda", detalle: "Colaborar con otro vecino", icono: "hand-heart", color: "verde", enlace: "ayuda.html#publicar/ofrece" },
  { nombre: "Publicar un clasificado", detalle: "Vender, buscar, cambiar o regalar", icono: "tag", color: "salvia", enlace: "clasificados.html#publicar" },
  { nombre: "Proponer una actividad", detalle: "Un encuentro, un taller o un grupo", icono: "calendar", color: "marron", enlace: "actividades.html#proponer" },
  { nombre: "Sumar tu emprendimiento", detalle: "Al directorio comercial, gratis", icono: "store", color: "terracota", enlace: "publicar-emprendimiento.html" },
];

const NOMBRES_ESTADO = {
  abierta: "Abierta", cancelado: "Cancelada", finalizado: "Finalizada", resuelto: "Resuelta", activo: "Activa", reservado: "Reservada",
  pausado: "Pausada", vendido: "Vendida", proximamente: "Próximamente", cancelada: "Cancelada", finalizada: "Finalizada",
  buscando: "Buscando participantes", formado: "Grupo formado", inactivo: "Inactiva",
};

document.querySelectorAll("[data-icono]").forEach((lugar) => { lugar.innerHTML = Icono(lugar.dataset.icono); });
mostrar("opciones-publicar", OPCIONES_PUBLICAR.map(TarjetaHerramienta).join(""));

function estadoVisible({ oculta, cambios_pedidos: cambios, vigente, estado }) {
  if (oculta) return { nombre: "Oculta por la moderación", tono: "terracota" };
  if (cambios) return { nombre: "Te pidieron cambios", tono: "terracota" };
  if (!vigente && ["abierta", "activo", "reservado"].includes(estado)) return { nombre: "Vencida", tono: "marron" };
  return { nombre: NOMBRES_ESTADO[estado], tono: vigente ? "salvia" : "arena" };
}

function FilaPublicacion(publicacion) {
  const modulo = MODULOS[publicacion.modulo];
  const { id, titulo, publicada, pendientes, archivada } = publicacion;
  return `<li class="fila">
    <span class="fila__icono tono-${modulo.color}">${Icono(modulo.icono)}</span>
    <div class="fila__datos">
      <h3><a href="${modulo.pagina}#${modulo.detalle}/${id}">${texto(titulo)}</a></h3>
      <p>${modulo.nombre} · ${publicadaLegible(publicada)}</p>
      <p>${Estado(estadoVisible(publicacion))}${pendientes ? ` <strong>${plural(pendientes, "solicitud pendiente", "solicitudes pendientes")}</strong>` : ""}</p>
    </div>
    <button class="enlace" type="button" data-archivar="${id}" data-valor="${!archivada}">${archivada ? "Sacar del archivo" : "Archivar"}<span class="solo-lector"> ${texto(titulo)}</span></button>
  </li>`;
}

async function mostrarPublicaciones() {
  const publicaciones = await Publicaciones.mias();
  const lista = (id, elegidas, vacio) => mostrar(id, elegidas.length ? elegidas.map(FilaPublicacion).join("") : `<li class="campo__ayuda">${vacio}</li>`);
  lista("lista-publicaciones", publicaciones.filter(({ archivada }) => !archivada), "Todavía no publicaste nada.");
  lista("lista-archivadas", publicaciones.filter(({ archivada }) => archivada), "No archivaste ninguna.");
}

document.addEventListener("click", ({ target }) => {
  const boton = target.closest("[data-archivar]");
  if (!boton) return;
  ocupar(boton, async () => {
    const archivar = boton.dataset.valor === "true";
    await Publicaciones.archivar(boton.dataset.archivar, archivar);
    await mostrarPublicaciones();
    mostrarAviso(archivar ? "La archivamos" : "Volvió a tus publicaciones");
  });
});

async function mostrarVista(alNavegar) {
  const vista = location.hash === "#publicar" ? "publicar" : "mias";
  document.title = `${vista === "publicar" ? "Publicar" : "Mis publicaciones"} | El Mollar Conecta`;
  document.querySelectorAll("[data-vista]").forEach((seccion) => { seccion.hidden = seccion.dataset.vista !== vista; });
  if (vista === "mias" && hayIngreso()) await mostrarPublicaciones();
  if (alNavegar) {
    const titulo = document.querySelector(`[data-vista="${vista}"] h1`);
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}
window.addEventListener("hashchange", () => intentar(() => mostrarVista(true)));
intentar(() => mostrarVista(false));
