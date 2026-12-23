// Reglas de Viajes compartidos. Son funciones puras: no tocan la página ni
// guardan nada. La futura base de datos debe aplicar estas mismas reglas.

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
