// Reglas de Viajes compartidos. Son funciones puras: no tocan la página ni
// guardan nada. Sirven para mostrar; la base de datos aplica las mismas y es la
// que decide (supabase/migrations).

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

// Quien necesita un traslado acepta a un solo conductor.
function lugaresLibres(viaje) {
  const { aceptada = 0 } = viaje.cantidades;
  if (viaje.tipo === "necesita") return aceptada ? 0 : viaje.pasajeros;
  return viaje.lugares - aceptada;
}

// El estado no se guarda: sale del cierre y de las solicitudes.
function estadoDelViaje(viaje) {
  if (viaje.cierre) return viaje.cierre;
  if (lugaresLibres(viaje) <= 0) return viaje.tipo === "ofrece" ? "completo" : "confirmado";
  if (viaje.cantidades.pendiente) return "pendiente";
  return viaje.cantidades.aceptada ? "confirmado" : "disponible";
}

function recibeSolicitudes(viaje) {
  return !viaje.cierre && !viaje.archivada && !viaje.oculta && lugaresLibres(viaje) > 0 && proximaSalida(viaje) !== null;
}

// Quita canceladas, finalizadas, vencidas, archivadas y ocultas. Primero las que tienen lugar y,
// entre ellas, las que salen antes.
function filtrarViajes(viajes, { fecha = "", destino = "", tipo = "" } = {}) {
  const orden = (viaje) => `${lugaresLibres(viaje) > 0 ? 0 : 1}${fecha || proximaSalida(viaje)}T${viaje.hora}`;
  return viajes
    .filter((viaje) => !viaje.cierre && !viaje.archivada && !viaje.oculta && proximaSalida(viaje))
    .filter((viaje) => !tipo || viaje.tipo === tipo)
    .filter((viaje) => !destino || viaje.destino === destino)
    .filter((viaje) => !fecha || (fecha >= proximaSalida(viaje) && ocurreEl(viaje, fecha)))
    .sort((a, b) => orden(a).localeCompare(orden(b)));
}
