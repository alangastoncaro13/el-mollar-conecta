// Componentes de Viajes compartidos. Reciben datos y devuelven HTML.
// Usan texto() e Icono() de components.js.

function EstadoViaje({ nombre, tono }) {
  return `<span class="estado-viaje tono-${tono}">${nombre}</span>`;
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

// La semana se muestra de lunes a domingo.
function diasLegibles(dias) {
  const orden = [1, 2, 3, 4, 5, 6, 0].filter((dia) => dias.includes(dia));
  if (orden.length === 7) return "Todos los días";
  if (orden.join() === "1,2,3,4,5") return "Lunes a viernes";
  return orden.map((dia) => DIAS_SEMANA[dia]).join(", ");
}

function DatoViaje(icono, contenido) {
  return contenido ? `<li>${Icono(icono)}<span>${contenido}</span></li>` : "";
}

function EtiquetaDemo({ propia }) {
  return `<p class="viaje__demo">${propia ? "Tu publicación de prueba" : "Ejemplo de publicación"}</p>`;
}

function EncabezadoViaje(viaje, etiqueta = "h3") {
  const ofrece = viaje.tipo === "ofrece";
  const accion = viaje.propia
    ? (ofrece ? "ofrecés viaje" : "necesitás traslado")
    : (ofrece ? "ofrece viaje" : "necesita traslado");
  return `<div class="viaje__encabezado">
      ${EtiquetaDemo(viaje)}
      ${EstadoViaje(ESTADOS_VIAJE[estadoDelViaje(viaje)])}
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
    ${DatoViaje("calendar", fechaLegible(salida))}
    ${DatoViaje("clock", `${texto(viaje.hora)} h aprox.${ofrece ? "" : ` · ${FLEXIBILIDAD[viaje.flexibilidad]}`}`)}
    ${DatoViaje("users", ofrece
      ? (libres > 0 ? `${plural(libres, "lugar libre", "lugares libres")} de ${viaje.lugares}` : "Sin lugares libres")
      : plural(viaje.pasajeros, "pasajero", "pasajeros"))}
    ${DatoViaje("arrow-left-right", regreso)}
    ${DatoViaje("repeat", ofrece && (esRecurrente(viaje) ? `Recurrente: ${diasLegibles(viaje.dias)}` : "Ocasional"))}
    ${DatoViaje("luggage", ofrece && EQUIPAJE[viaje.equipaje])}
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

function BotonFlujo(accion, nombre, { solicitud = "", secundario = false, deshabilitado = false } = {}) {
  return `<button class="boton${secundario ? " boton--secundario" : ""}" type="button" data-flujo="${accion}"
    ${solicitud ? `data-solicitud="${texto(solicitud)}"` : ""}${deshabilitado ? " disabled" : ""}>${nombre}</button>`;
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
    ${EstadoViaje(ESTADOS_SOLICITUD[solicitud.estado])}
    ${botones ? `<div class="botones-viaje">${botones}</div>` : ""}
    ${parte === "publica" && pendiente && sinLugar ? '<p class="campo__ayuda">No quedan lugares suficientes para aceptarla.</p>' : ""}
  </li>`;
}

function ListaSolicitudes(solicitudes, viaje, parte, vacio) {
  return solicitudes.length
    ? `<ul class="solicitudes">${solicitudes.map((solicitud) => SolicitudViaje(solicitud, viaje, parte)).join("")}</ul>`
    : `<p class="campo__ayuda">${vacio}</p>`;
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

function ReporteViaje() {
  return `<details class="reporte">
    <summary>${Icono("flag")}Reportar</summary>
    <form class="reporte__formulario">
      <div class="campo">
        <label for="reporte-sobre">¿Qué querés reportar?</label>
        <select id="reporte-sobre"><option>Esta publicación</option><option>A esta persona</option></select>
      </div>
      <div class="campo">
        <label for="reporte-motivo">Motivo</label>
        <select id="reporte-motivo">
          <option>Transporte comercial o cobro de tarifa</option>
          <option>Datos personales a la vista</option>
          <option>Trato irrespetuoso o conducta insegura</option>
          <option>Información falsa</option>
          <option>Otro</option>
        </select>
      </div>
      <button class="boton" type="submit" disabled>Envío todavía no habilitado</button>
    </form>
  </details>`;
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
    ${ReporteViaje()}`;
}
