// Componentes de Viajes compartidos. Reciben datos y devuelven HTML.
// Usan texto() e Icono() de components.js y las piezas de comunidad.js y
// coordinacion.js.

// La semana se muestra de lunes a domingo.
function diasLegibles(dias) {
  const orden = [1, 2, 3, 4, 5, 6, 0].filter((dia) => dias.includes(dia));
  if (orden.length === 7) return "Todos los días";
  if (orden.join() === "1,2,3,4,5") return "Lunes a viernes";
  return orden.map((dia) => DIAS_SEMANA[dia]).join(", ");
}

function EncabezadoViaje(viaje, etiqueta = "h3") {
  const ofrece = viaje.tipo === "ofrece";
  const accion = viaje.propia
    ? (ofrece ? "ofrecés viaje" : "necesitás traslado")
    : (ofrece ? "ofrece viaje" : "necesita traslado");
  return `<div class="viaje__encabezado">
      ${EtiquetaPublicacion(viaje)}
      ${Estado(ESTADOS_VIAJE[estadoDelViaje(viaje)])}
    </div>
    <div class="viaje__recorrido">
      ${Icono(ofrece ? "car-front" : "user")}
      <div>
        <${etiqueta}>${texto(viaje.origen)} <span aria-hidden="true">→</span><span class="solo-lector"> a </span> ${texto(viaje.destino)}</${etiqueta}>
        <p><strong>${texto(viaje.nombre)}</strong> ${accion}</p>
      </div>
    </div>`;
}

function DatosViaje(viaje) {
  const ofrece = viaje.tipo === "ofrece";
  const salida = proximaSalida(viaje) || viaje.fecha;
  const libres = lugaresLibres(viaje);
  const regreso = viaje.idaVuelta
    ? (ofrece ? `Ida y vuelta${viaje.horaRegreso ? `, regreso ${viaje.horaRegreso} h aprox.` : ""}` : "Necesita ida y vuelta")
    : "Solo ida";

  return `<ul class="viaje__datos">
    ${Dato("calendar", fechaLegible(salida))}
    ${Dato("clock", `${texto(viaje.hora)} h aprox.${ofrece ? "" : ` · ${FLEXIBILIDAD[viaje.flexibilidad]}`}`)}
    ${Dato("users", ofrece
      ? (libres > 0 ? `${plural(libres, "lugar libre", "lugares libres")} de ${viaje.lugares}` : "Sin lugares libres")
      : plural(viaje.pasajeros, "pasajero", "pasajeros"))}
    ${Dato("arrow-left-right", regreso)}
    ${Dato("repeat", ofrece && (esRecurrente(viaje) ? `Recurrente: ${diasLegibles(viaje.dias)}` : "Ocasional"))}
    ${Dato("luggage", ofrece && EQUIPAJE[viaje.equipaje])}
    ${Dato("shopping-basket", ofrece && viaje.aceptaMandados && "Puede hacer algún mandado, si le queda cómodo")}
  </ul>`;
}

function TarjetaViaje(viaje) {
  const accion = viaje.tipo === "ofrece" ? "Solicitar lugar" : "Ofrecer traslado";
  const puedeResponder = !viaje.propia && recibeSolicitudes(viaje);
  return `<li class="viaje">
    ${EncabezadoViaje(viaje)}
    ${DatosViaje(viaje)}
    ${viaje.observaciones ? `<p class="viaje__observaciones">${texto(viaje.observaciones)}</p>` : ""}
    <a class="boton viaje__accion" href="#publicacion/${encodeURIComponent(viaje.id)}">
      ${puedeResponder ? accion : "Ver detalle"}<span class="solo-lector">: ${texto(viaje.nombre)}, de ${texto(viaje.origen)} a ${texto(viaje.destino)}</span>
    </a>
  </li>`;
}

function SinViajes(mensaje, conFiltros) {
  return `<li class="sin-resultados">
    <p>${mensaje}</p>
    ${conFiltros ? '<button class="boton boton--secundario" type="button" data-limpiar-viajes>Quitar filtros</button>' : EnlaceDemo("viajes.html")}
  </li>`;
}

function SolicitudViaje(solicitud, viaje) {
  const pendiente = !viaje.cierre && solicitud.estado === "pendiente";
  const sinLugar = solicitud.cantidad > lugaresLibres(viaje);
  return SolicitudRecibida(solicitud, {
    publicacion: viaje.id,
    detalle: viaje.tipo === "ofrece" ? plural(solicitud.cantidad, "lugar", "lugares") : "ofrece traslado",
    estados: ESTADOS_SOLICITUD,
    puedeQuitar: !viaje.cierre,
    nota: pendiente && sinLugar ? "No quedan lugares suficientes para aceptarla." : "",
    acciones: pendiente
      ? BotonFlujo("aceptar", "Aceptar", { solicitud: solicitud.id, deshabilitado: sinLugar }) + BotonFlujo("rechazar", "Rechazar", { solicitud: solicitud.id, secundario: true })
      : "",
  });
}

function FormularioRespuesta(viaje) {
  const ofrece = viaje.tipo === "ofrece";
  const lugares = Array.from({ length: lugaresLibres(viaje) }, (_, i) => `<option>${i + 1}</option>`).join("");
  return `<form class="respuesta" data-responder>
    ${ofrece
    ? `<div class="campo"><label for="respuesta-lugares">Lugares</label><select id="respuesta-lugares" name="lugares">${lugares}</select></div>`
    : `<input type="hidden" name="lugares" value="${viaje.pasajeros}">`}
    <button class="boton" type="submit">${ofrece ? "Solicitar lugar" : "Ofrecer traslado"}</button>
  </form>`;
}

function CoordinacionViaje(viaje) {
  const ofrece = viaje.tipo === "ofrece";
  if (!viaje.propia) {
    return ParteAjena({
      publicacion: viaje,
      titulo: ofrece ? "Tu solicitud" : "Tu ofrecimiento",
      mia: solicitudPropia(viaje),
      estados: ESTADOS_SOLICITUD,
      cancelar: ofrece ? "Cancelar solicitud" : "Cancelar ofrecimiento",
      responder: recibeSolicitudes(viaje) ? FormularioRespuesta(viaje) : "",
    });
  }
  const yaSalio = `${viaje.fecha}T${viaje.hora}` <= ahoraEnSalta();
  return PartePropia({
    publicacion: viaje,
    titulo: ofrece ? "Solicitudes de lugar" : "Ofrecimientos",
    ayuda: "Los nombres los ves solo vos.",
    vacio: "Todavía nadie respondió. Te avisamos cuando pase.",
    solicitudes: viaje.solicitudes.map((solicitud) => SolicitudViaje(solicitud, viaje)),
    acciones: viaje.cierre ? "" : [
      `<a class="boton" href="#editar/${viaje.id}">${Icono("pencil")}Editar</a>`,
      yaSalio && viaje.cantidades.aceptada ? BotonFlujo("finalizar", "Marcar como finalizado", { secundario: true }) : "",
      BotonFlujo("cancelar", "Cancelar publicación", { secundario: true }),
    ].join(""),
  });
}

function DetalleViaje(viaje) {
  const condiciones = viaje.tipo === "ofrece"
    ? "Viaje entre vecinos, sin tarifa. Se confirma cuando el conductor acepta."
    : "Traslado entre vecinos, sin tarifa. Se confirma cuando quien lo pidió acepta.";
  const vencido = !viaje.cierre && !proximaSalida(viaje);

  return `
    <article class="viaje viaje--detalle">
      ${EncabezadoViaje(viaje, "h1")}
      ${AvisosPropios(viaje)}
      ${DatosViaje(viaje)}
      ${viaje.observaciones ? `<p class="viaje__observaciones">${texto(viaje.observaciones)}</p>` : ""}
      <p class="campo__ayuda">${condiciones} <a class="enlace" href="#condiciones">Ver condiciones</a></p>
      ${vencido ? `<p class="nota">${Icono("clock")}<span>La fecha ya pasó: no aparece más en el listado.</span></p>` : ""}
      ${BotonCompartir()}
    </article>
    ${CoordinacionViaje(viaje)}
    ${viaje.propia ? "" : Reporte({ publicacion: viaje.id })}`;
}
