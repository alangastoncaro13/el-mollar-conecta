// Componentes de Ayuda vecinal. Reciben datos y devuelven HTML.
// Usan texto() e Icono() de components.js y las piezas de comunidad.js.

const MOTIVOS_REPORTE_AYUDA = [
  "Contenido ilegal o peligroso",
  "Cobro o actividad comercial",
  "Datos personales a la vista",
  "Trato irrespetuoso o conducta insegura",
  "Información falsa",
  "Otro",
];

function publicadaLegible(fecha) {
  const hoy = ahoraEnSalta().slice(0, 10);
  if (fecha === hoy) return "Publicado hoy";
  if (fecha === sumarDias(hoy, -1)) return "Publicado ayer";
  return `Publicado el ${fechaCorta(fecha)}`;
}

function fechaCorta(fecha) {
  return new Date(`${fecha}T12:00:00Z`).toLocaleDateString("es-AR", { day: "numeric", month: "long", timeZone: "UTC" });
}

function EncabezadoAyuda(publicacion, etiqueta = "h3") {
  const categoria = categoriaAyuda(publicacion.categoria);
  const tipo = TIPOS_AYUDA[publicacion.tipo];
  return `<div class="viaje__encabezado">
      ${EtiquetaDemo(publicacion)}
      ${Estado(ESTADOS_AYUDA[estadoDeAyuda(publicacion)])}
    </div>
    <div class="ayuda__titulo">
      <span class="ayuda__icono tono-${categoria.color}">${Icono(categoria.icono)}</span>
      <div>
        <p class="tarjeta__categoria">${texto(categoria.nombre)}</p>
        <${etiqueta}>${texto(publicacion.titulo)}</${etiqueta}>
        <p><strong>${texto(publicacion.nombre)}</strong> ${publicacion.propia ? tipo.vos : tipo.vecino}</p>
      </div>
    </div>`;
}

function ImagenAyuda({ imagen }) {
  return imagen ? `<img class="ayuda__imagen" src="${texto(imagen)}" alt="Imagen de la publicación">` : "";
}

function DatosAyuda(publicacion, completos) {
  const { fecha, zona, publicada, detalles } = publicacion;
  const categoria = categoriaAyuda(publicacion.categoria);
  const propios = completos ? (categoria.campos || []).filter((campo) => detalles[campo]) : [];
  return `<ul class="viaje__datos">
    ${Dato("calendar", publicadaLegible(publicada))}
    ${Dato("clock", fecha && `${categoria.fechaTarjeta} ${fechaCorta(fecha)}`)}
    ${Dato("map-pin", texto(zona))}
    ${propios.map((campo) => {
      const { etiqueta, icono, tipo } = CAMPOS_AYUDA[campo];
      return Dato(icono, `${etiqueta}: ${tipo === "fecha" ? fechaCorta(detalles[campo]) : texto(detalles[campo])}`);
    }).join("")}
  </ul>`;
}

function TarjetaAyuda(publicacion) {
  const puedeResponder = !publicacion.propia && recibeRespuestas(publicacion);
  return `<li class="viaje">
    ${EncabezadoAyuda(publicacion)}
    ${ImagenAyuda(publicacion)}
    <p class="ayuda__descripcion ayuda__descripcion--breve">${texto(publicacion.descripcion)}</p>
    ${DatosAyuda(publicacion)}
    <a class="boton viaje__accion" href="#publicacion/${encodeURIComponent(publicacion.id)}">
      ${puedeResponder ? TIPOS_AYUDA[publicacion.tipo].accion : "Ver detalle"}<span class="solo-lector">: ${texto(publicacion.titulo)}, de ${texto(publicacion.nombre)}</span>
    </a>
  </li>`;
}

function SinAyuda(hayFiltros) {
  return `<li class="sin-resultados">
    <p>${hayFiltros ? "No hay publicaciones con esos filtros." : "Todavía no hay publicaciones."}</p>
    ${hayFiltros ? '<button class="boton boton--secundario" type="button" data-limpiar-ayuda>Quitar filtros</button>' : ""}
  </li>`;
}

// parte: "publica" (acepta o rechaza) o "responde" (puede cancelar la suya).
function RespuestaAyuda(respuesta, publicacion, parte) {
  const { id, nombre, estado } = respuesta;
  const abierta = !publicacion.cierre;
  const opcionesBoton = { solicitud: id };
  let botones = "";

  if (parte === "publica" && abierta && estado === "pendiente") {
    botones = BotonFlujo("aceptar", "Aceptar", { ...opcionesBoton, deshabilitado: Boolean(respuestaCon(publicacion, "aceptada")) })
      + BotonFlujo("rechazar", "Rechazar", { ...opcionesBoton, secundario: true });
  }
  if (parte === "responde" && abierta && ["pendiente", "aceptada"].includes(estado)) {
    botones = BotonFlujo("cancelar-respuesta", publicacion.tipo === "necesita" ? "Cancelar ofrecimiento" : "Cancelar pedido", { ...opcionesBoton, secundario: true });
  }

  return `<li class="solicitud">
    <p><strong>${texto(nombre)}</strong> · ${publicacion.tipo === "necesita" ? "ofrece ayuda" : "pide colaboración"}</p>
    ${Estado(ESTADOS_RESPUESTA[estado])}
    ${botones ? `<div class="botones-viaje">${botones}</div>` : ""}
  </li>`;
}

function ListaRespuestas(respuestas, publicacion, parte, vacio) {
  return respuestas.length
    ? `<ul class="solicitudes">${respuestas.map((respuesta) => RespuestaAyuda(respuesta, publicacion, parte)).join("")}</ul>`
    : `<p class="campo__ayuda">${vacio}</p>`;
}

function DetalleAyuda(publicacion) {
  const necesita = publicacion.tipo === "necesita";
  const abierta = !publicacion.cierre;
  const enCoordinacion = estadoDeAyuda(publicacion) === "coordinacion";
  const enviadas = publicacion.propia ? publicacion.respuestas : publicacion.respuestas.filter(({ nombre }) => nombre === "Vos");
  const tengoActiva = !publicacion.propia && enviadas.some(({ estado }) => ["pendiente", "aceptada"].includes(estado));
  const vencida = abierta && !enCoordinacion && ayudaVencida(publicacion);
  const accion = publicacion.propia
    ? (necesita ? "Simular un ofrecimiento" : "Simular un pedido")
    : TIPOS_AYUDA[publicacion.tipo].accion;

  return `
    <article class="viaje viaje--detalle">
      ${EncabezadoAyuda(publicacion, "h1")}
      ${ImagenAyuda(publicacion)}
      <p class="ayuda__descripcion">${texto(publicacion.descripcion)}</p>
      ${DatosAyuda(publicacion, true)}
      ${publicacion.observaciones ? `<p class="viaje__observaciones">${texto(publicacion.observaciones)}</p>` : ""}
      <p class="campo__ayuda">Colaboración voluntaria, sin pagos. Se confirma cuando quien publicó acepta. <a class="enlace" href="#condiciones">Ver condiciones</a></p>
      ${vencida ? `<p class="nota">${Icono("clock")}<span>El plazo ya pasó: no aparece más en el listado.</span></p>` : ""}
    </article>

    <section class="coordinacion" aria-labelledby="titulo-coordinacion">
      <h2 id="titulo-coordinacion">Coordinación</h2>
      <p class="nota">${Icono("info")}<span><strong>Demostración.</strong> Acá probás las dos partes. Nadie recibe tus respuestas y todo se borra al recargar la página.</span></p>
      <div class="partes">
        <div class="parte">
          <h3>${necesita ? "Quien quiere ayudar" : "Quien pide colaboración"}</h3>
          ${ListaRespuestas(enviadas, publicacion, "responde", publicacion.propia ? "Todavía nadie respondió." : "Todavía no respondiste.")}
          ${recibeRespuestas(publicacion) && !tengoActiva ? `<div class="botones-viaje">${BotonFlujo("responder", accion)}</div>` : ""}
        </div>
        <div class="parte">
          <h3>${necesita ? "Quien necesita ayuda" : "Quien ofrece colaborar"}</h3>
          ${ListaRespuestas(publicacion.respuestas, publicacion, "publica", "Acá van a aparecer las respuestas para aceptar o rechazar.")}
          ${abierta ? `<div class="botones-viaje">
            ${BotonFlujo("resolver", "Marcar como resuelto")}
            ${BotonFlujo("cancelar", "Cancelar publicación", { secundario: true })}
          </div>` : ""}
        </div>
      </div>
      ${enCoordinacion ? `<p class="nota">${Icono("lock")}<span><strong>Coordinación privada.</strong> Con la respuesta aceptada, las dos partes van a poder ponerse de acuerdo acá. Todavía no está habilitada.</span></p>` : ""}
      ${AvisosFuturos(publicacion.avisos)}
    </section>
    ${Reporte(MOTIVOS_REPORTE_AYUDA)}`;
}
