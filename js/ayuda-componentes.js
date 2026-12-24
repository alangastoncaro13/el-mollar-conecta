// Componentes de Ayuda vecinal. Reciben datos y devuelven HTML.
// Usan texto() e Icono() de components.js y las piezas de comunidad.js y
// coordinacion.js.

function EncabezadoAyuda(publicacion, etiqueta = "h3") {
  const categoria = categoriaAyuda(publicacion.categoria);
  const tipo = TIPOS_AYUDA[publicacion.tipo];
  return `<div class="viaje__encabezado">
      ${EtiquetaPublicacion(publicacion)}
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

function ImagenAyuda({ fotos: [foto] }, ancho = LADO_MINIATURA) {
  return foto ? `<img class="ayuda__imagen" src="${texto(direccionFoto(foto, ancho, ancho))}" alt="Imagen de la publicación" loading="lazy">` : "";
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
    ${hayFiltros ? '<button class="boton boton--secundario" type="button" data-limpiar-ayuda>Quitar filtros</button>' : EnlaceDemo("ayuda.html")}
  </li>`;
}

function RespuestaAyuda(respuesta, publicacion) {
  const pendiente = !publicacion.cierre && respuesta.estado === "pendiente";
  return SolicitudRecibida(respuesta, {
    publicacion: publicacion.id,
    detalle: publicacion.tipo === "necesita" ? "ofrece ayuda" : "pide colaboración",
    estados: ESTADOS_RESPUESTA,
    puedeQuitar: !publicacion.cierre,
    acciones: pendiente
      ? BotonFlujo("aceptar", "Aceptar", { solicitud: respuesta.id, deshabilitado: Boolean(publicacion.cantidades.aceptada) })
        + BotonFlujo("rechazar", "Rechazar", { solicitud: respuesta.id, secundario: true })
      : "",
  });
}

function CoordinacionAyuda(publicacion) {
  const necesita = publicacion.tipo === "necesita";
  if (!publicacion.propia) {
    return ParteAjena({
      publicacion,
      titulo: necesita ? "Tu ofrecimiento" : "Tu pedido",
      mia: solicitudPropia(publicacion),
      estados: ESTADOS_RESPUESTA,
      cancelar: necesita ? "Cancelar ofrecimiento" : "Cancelar pedido",
      responder: recibeRespuestas(publicacion) ? `<div class="botones-viaje">${BotonFlujo("responder", TIPOS_AYUDA[publicacion.tipo].accion)}</div>` : "",
    });
  }
  return PartePropia({
    publicacion,
    titulo: "Respuestas",
    ayuda: "Los nombres los ves solo vos. Se coordina con una persona por vez.",
    vacio: "Todavía nadie respondió. Te avisamos cuando pase.",
    solicitudes: publicacion.solicitudes.map((respuesta) => RespuestaAyuda(respuesta, publicacion)),
    acciones: publicacion.cierre ? "" : `<a class="boton" href="#editar/${publicacion.id}">${Icono("pencil")}Editar</a>
      ${BotonFlujo("resolver", "Marcar como resuelto", { secundario: true })}
      ${BotonFlujo("cancelar", "Cancelar publicación", { secundario: true })}`,
  });
}

function DetalleAyuda(publicacion) {
  const vencida = !publicacion.cierre && estadoDeAyuda(publicacion) !== "coordinacion" && ayudaVencida(publicacion);
  return `
    <article class="viaje viaje--detalle">
      ${EncabezadoAyuda(publicacion, "h1")}
      ${AvisosPropios(publicacion)}
      ${ImagenAyuda(publicacion, 1000)}
      <p class="ayuda__descripcion">${texto(publicacion.descripcion)}</p>
      ${DatosAyuda(publicacion, true)}
      ${publicacion.observaciones ? `<p class="viaje__observaciones">${texto(publicacion.observaciones)}</p>` : ""}
      <p class="campo__ayuda">Colaboración voluntaria, sin pagos. Se confirma cuando quien publicó acepta. <a class="enlace" href="#condiciones">Ver condiciones</a></p>
      ${vencida ? `<p class="nota">${Icono("clock")}<span>El plazo ya pasó: no aparece más en el listado.</span></p>` : ""}
      ${BotonCompartir()}
    </article>
    ${CoordinacionAyuda(publicacion)}
    ${publicacion.propia ? "" : Reporte({ publicacion: publicacion.id })}`;
}
