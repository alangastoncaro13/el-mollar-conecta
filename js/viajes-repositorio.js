// Único acceso a los viajes. Traduce entre lo que guarda la base de datos y los
// nombres que usa la página. Ver docs/viajes-base-de-datos.md.

const RepositorioViajes = (() => {
  const aViaje = (ficha) => ({
    ...datosComunes(ficha),
    tipo: ficha.tipo,
    origen: ficha.origen,
    destino: ficha.destino,
    fecha: ficha.fecha,
    hora: horaCorta(ficha.hora),
    idaVuelta: ficha.ida_vuelta,
    horaRegreso: horaCorta(ficha.hora_regreso),
    dias: ficha.dias,
    lugares: ficha.lugares,
    equipaje: ficha.equipaje,
    aceptaMandados: ficha.acepta_mandados,
    pasajeros: ficha.pasajeros,
    flexibilidad: ficha.flexibilidad,
    observaciones: ficha.observaciones,
    cierre: ficha.estado === "abierta" ? null : ficha.estado,
  });

  const aFicha = (viaje) => ({
    tipo: viaje.tipo,
    origen: viaje.origen,
    destino: viaje.destino,
    fecha: viaje.fecha,
    hora: viaje.hora,
    ida_vuelta: viaje.idaVuelta,
    hora_regreso: viaje.horaRegreso || null,
    dias: viaje.dias || [],
    lugares: viaje.lugares || null,
    equipaje: viaje.equipaje || null,
    acepta_mandados: Boolean(viaje.aceptaMandados),
    pasajeros: viaje.pasajeros || null,
    flexibilidad: viaje.flexibilidad || null,
    observaciones: viaje.observaciones,
  });

  return {
    async listar() {
      return (await Publicaciones.listar("viajes")).map(aViaje);
    },

    async obtener(id) {
      const ficha = await Publicaciones.obtener("viajes", id);
      return ficha && aViaje(ficha);
    },

    // Con id, edita. Devuelve el id.
    publicar(datos, id) {
      return Publicaciones.publicar("viajes", aFicha(datos), { id });
    },

    // Pide un lugar en un viaje, u ofrece un traslado a quien lo necesita.
    responder: (id, lugares) => Publicaciones.responder(id, lugares),
    aceptar: (solicitud) => Publicaciones.resolver(solicitud, "aceptada"),
    rechazar: (solicitud) => Publicaciones.resolver(solicitud, "rechazada"),
    cancelarSolicitud: (solicitud) => Publicaciones.cancelarSolicitud(solicitud),
    // cierre: "cancelado" o "finalizado".
    cerrar: (id, cierre) => Publicaciones.cambiarEstado(id, cierre),
  };
})();
