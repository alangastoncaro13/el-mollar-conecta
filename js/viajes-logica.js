// Reglas de Viajes compartidos. Son funciones puras: no tocan la página ni
// guardan nada. La futura base de datos debe aplicar estas mismas reglas.

// Fecha y hora de Salta (UTC-3, sin horario de verano): "2026-01-31T08:30".
function ahoraEnSalta() {
  return new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

function sumarDias(fecha, dias) {
  const dia = new Date(`${fecha}T12:00:00Z`);
  dia.setUTCDate(dia.getUTCDate() + dias);
  return dia.toISOString().slice(0, 10);
}

function diaDeLaSemana(fecha) {
  return new Date(`${fecha}T12:00:00Z`).getUTCDay();
}

function esRecurrente(viaje) {
  return Boolean(viaje.dias?.length);
}

function ocurreEl(viaje, fecha) {
  if (!esRecurrente(viaje)) return viaje.fecha === fecha;
  return fecha >= viaje.fecha
    && fecha < sumarDias(viaje.fecha, VIGENCIA_RECURRENTE)
    && viaje.dias.includes(diaDeLaSemana(fecha));
}

// Próxima fecha en la que sale, o null si ya venció.
function proximaSalida(viaje, ahora = ahoraEnSalta()) {
  const hoy = ahora.slice(0, 10);
  const inicio = viaje.fecha > hoy ? viaje.fecha : hoy;
  const intentos = esRecurrente(viaje) ? 8 : 1;

  for (let i = 0; i < intentos; i += 1) {
    const fecha = sumarDias(inicio, i);
    if (ocurreEl(viaje, fecha) && `${fecha}T${viaje.hora}` > ahora) return fecha;
  }
  return null;
}

function solicitudesCon(viaje, estado) {
  return viaje.solicitudes.filter((solicitud) => solicitud.estado === estado);
}

// Quien necesita un traslado acepta a un solo conductor.
function lugaresLibres(viaje) {
  const aceptadas = solicitudesCon(viaje, "aceptada");
  if (viaje.tipo === "necesita") return aceptadas.length ? 0 : viaje.pasajeros;
  return viaje.lugares - aceptadas.reduce((total, { lugares }) => total + lugares, 0);
}

// El estado no se guarda: sale del cierre y de las solicitudes.
function estadoDelViaje(viaje) {
  if (viaje.cierre) return viaje.cierre;
  if (lugaresLibres(viaje) <= 0) return viaje.tipo === "ofrece" ? "completo" : "confirmado";
  if (solicitudesCon(viaje, "pendiente").length) return "pendiente";
  return solicitudesCon(viaje, "aceptada").length ? "confirmado" : "disponible";
}

function recibeSolicitudes(viaje) {
  return !viaje.cierre && lugaresLibres(viaje) > 0 && proximaSalida(viaje) !== null;
}

// Quita canceladas, finalizadas y vencidas. Primero las que tienen lugar y,
// entre ellas, las que salen antes.
function filtrarViajes(viajes, { fecha = "", destino = "", tipo = "" } = {}) {
  const orden = (viaje) => `${lugaresLibres(viaje) > 0 ? 0 : 1}${fecha || proximaSalida(viaje)}T${viaje.hora}`;
  return viajes
    .filter((viaje) => !viaje.cierre && proximaSalida(viaje))
    .filter((viaje) => !tipo || viaje.tipo === tipo)
    .filter((viaje) => !destino || viaje.destino === destino)
    .filter((viaje) => !fecha || (fecha >= proximaSalida(viaje) && ocurreEl(viaje, fecha)))
    .sort((a, b) => orden(a).localeCompare(orden(b)));
}

// Busca datos que no deben quedar a la vista. Devuelve el motivo o "".
function datoNoPermitido(valor) {
  const sinHorarios = valor.replace(/\ba las? \d{1,2}([:.]\d{2})?/gi, "");
  if (/\S+@\S+\.\S+/.test(valor)) return "No escribas correos: quedarían a la vista de todos.";
  if (/(?:\d[\s.\-()]*){7,}/.test(valor)) return "No escribas teléfonos ni documentos: quedarían a la vista de todos.";
  if (/\b[a-z]{2}\d{3}[a-z]{2}\b|\b[a-z]{3}\d{3}\b/i.test(valor) || /\b[A-Z]{2}[ -]\d{3}[ -][A-Z]{2}\b|\b[A-Z]{3}[ -]\d{3}\b/.test(valor)) {
    return "No escribas patentes: quedarían a la vista de todos.";
  }
  if (/\b(calle|avenida|av|pasaje|manzana|mza|mz|lote)\b\.?\s+(?:[^\s\d,;]+\s+){0,3}\d/i.test(sinHorarios)) {
    return "No escribas domicilios exactos: alcanza con la localidad o la zona.";
  }
  if (/\$\s?\d|\d\s?pesos\b/i.test(valor)) return "No pongas precios ni tarifas: los viajes no son un servicio comercial.";
  return "";
}
