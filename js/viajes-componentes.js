// Componentes de Viajes compartidos. Reciben datos y devuelven HTML.
// Usan texto() e Icono() de components.js y las piezas de comunidad.js.

const MOTIVOS_REPORTE_VIAJE = [
  "Transporte comercial o cobro de tarifa",
  "Datos personales a la vista",
  "Trato irrespetuoso o conducta insegura",
  "Información falsa",
  "Otro",
];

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
      ${EtiquetaDemo(viaje)}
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
    ${conFiltros ? '<button class="boton boton--secundario" type="button" data-limpiar-viajes>Quitar filtros</button>' : ""}
  </li>`;
}

// parte: "publica" (acepta o rechaza) o "responde" (puede cancelar la suya).
function SolicitudViaje(solicitud, viaje, parte) {
  const abierta = !viaje.cierre;
  const pendiente = abierta && solicitud.estado === "pendiente";
  const sinLugar = solicitud.lugares > lugaresLibres(viaje);
  const opciones = { solicitud: solicitud.id };
  let botones = "";

  if (parte === "publica" && pendiente) {
    botones = BotonFlujo("aceptar", "Aceptar", { ...opciones, deshabilitado: sinLugar })
      + BotonFlujo("rechazar", "Rechazar", { ...opciones, secundario: true });
  }
  if (parte === "responde" && abierta && ["pendiente", "aceptada"].includes(solicitud.estado)) {
    botones = BotonFlujo("cancelar-solicitud", viaje.tipo === "ofrece" ? "Cancelar solicitud" : "Cancelar ofrecimiento", { ...opciones, secundario: true });
  }

  return `<li class="solicitud">
    <p><strong>${texto(solicitud.nombre)}</strong>${viaje.tipo === "ofrece" ? ` · ${plural(solicitud.lugares, "lugar", "lugares")}` : " · ofrece traslado"}</p>
    ${Estado(ESTADOS_SOLICITUD[solicitud.estado])}
    ${botones ? `<div class="botones-viaje">${botones}</div>` : ""}
    ${parte === "publica" && pendiente && sinLugar ? '<p class="campo__ayuda">No quedan lugares suficientes para aceptarla.</p>' : ""}
  </li>`;
}

function ListaSolicitudes(solicitudes, viaje, parte, vacio) {
  return solicitudes.length
    ? `<ul class="solicitudes">${solicitudes.map((solicitud) => SolicitudViaje(solicitud, viaje, parte)).join("")}</ul>`
    : `<p class="campo__ayuda">${vacio}</p>`;
}

function FormularioRespuesta(viaje) {
  const ofrece = viaje.tipo === "ofrece";
  const lugares = Array.from({ length: lugaresLibres(viaje) }, (_, i) => `<option>${i + 1}</option>`).join("");
  const boton = viaje.propia
    ? (ofrece ? "Simular una solicitud" : "Simular un ofrecimiento")
    : (ofrece ? "Solicitar lugar" : "Ofrecer traslado");
  return `<form class="respuesta" data-responder>
    ${ofrece
      ? `<div class="campo"><label for="respuesta-lugares">Lugares</label><select id="respuesta-lugares" name="lugares">${lugares}</select></div>`
      : `<input type="hidden" name="lugares" value="${viaje.pasajeros}">`}
    <button class="boton" type="submit">${boton}</button>
  </form>`;
}

function DetalleViaje(viaje) {
  const ofrece = viaje.tipo === "ofrece";
  const abierta = !viaje.cierre;
  const aceptadas = solicitudesCon(viaje, "aceptada");
  const misSolicitudes = viaje.propia ? viaje.solicitudes : viaje.solicitudes.filter(({ nombre }) => nombre === "Vos");
  const tengoActiva = !viaje.propia && misSolicitudes.some(({ estado }) => ["pendiente", "aceptada"].includes(estado));
  const vencida = abierta && !proximaSalida(viaje);
  const sinRespuestas = viaje.propia
    ? "Todavía nadie respondió."
    : (ofrece ? "Todavía no pediste un lugar." : "Todavía no ofreciste el traslado.");
  const condiciones = ofrece
    ? "Viaje entre vecinos, sin tarifa. Se confirma cuando el conductor acepta."
    : "Traslado entre vecinos, sin tarifa. Se confirma cuando quien lo pidió acepta.";

  return `
    <article class="viaje viaje--detalle">
      ${EncabezadoViaje(viaje, "h1")}
      ${DatosViaje(viaje)}
      ${viaje.observaciones ? `<p class="viaje__observaciones">${texto(viaje.observaciones)}</p>` : ""}
      <p class="campo__ayuda">${condiciones} <a class="enlace" href="#condiciones">Ver condiciones</a></p>
      ${vencida ? `<p class="nota">${Icono("clock")}<span>La fecha ya pasó: no aparece más en el listado.</span></p>` : ""}
    </article>

    <section class="coordinacion" aria-labelledby="titulo-coordinacion">
      <h2 id="titulo-coordinacion">Coordinación</h2>
      <p class="nota">${Icono("info")}<span><strong>Demostración.</strong> Acá probás las dos partes. Nadie recibe tus solicitudes y todo se borra al recargar la página.</span></p>
      <div class="partes">
        <div class="parte">
          <h3>${ofrece ? "Quien pide un lugar" : "Quien ofrece llevar"}</h3>
          ${ListaSolicitudes(misSolicitudes, viaje, "responde", sinRespuestas)}
          ${recibeSolicitudes(viaje) && !tengoActiva ? FormularioRespuesta(viaje) : ""}
        </div>
        <div class="parte">
          <h3>${ofrece ? "Quien conduce" : "Quien necesita viajar"}</h3>
          ${ListaSolicitudes(viaje.solicitudes, viaje, "publica", "Acá van a aparecer las solicitudes para aceptar o rechazar.")}
          ${abierta ? `<div class="botones-viaje">
            ${aceptadas.length ? BotonFlujo("finalizar", "Marcar como finalizado") : ""}
            ${BotonFlujo("cancelar", "Cancelar publicación", { secundario: true })}
          </div>` : ""}
        </div>
      </div>
      ${abierta && aceptadas.length ? `<p class="nota">${Icono("lock")}<span><strong>Coordinación privada.</strong> Con la solicitud aceptada, las dos partes van a poder acordar acá el punto de encuentro. Todavía no está habilitada.</span></p>` : ""}
      ${AvisosFuturos(viaje.avisos)}
    </section>
    ${Reporte(MOTIVOS_REPORTE_VIAJE)}`;
}
