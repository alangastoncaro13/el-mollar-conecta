// Único acceso a las publicaciones y solicitudes de viajes.
//
// Hoy es una demostración: todo vive en la memoria de esta pestaña y se borra
// al recargar. No se envía, no se guarda y nadie más lo ve. Para conectar una
// base de datos se reemplaza este archivo y se mantienen los nombres de las
// funciones, que ya son asíncronas. Ver docs/viajes-base-de-datos.md.

const RepositorioViajes = (() => {
  let contador = 0;
  const nuevoId = () => `prueba-${contador += 1}`;

  const viajes = EJEMPLOS_VIAJES.map(({ enDias, ...ejemplo }) => ({
    ...ejemplo,
    fecha: sumarDias(ahoraEnSalta().slice(0, 10), enDias),
    propia: false,
    cierre: null,
    avisos: [],
  }));

  // Devuelve copias: la página no puede cambiar los datos por su cuenta.
  const copia = (dato) => JSON.parse(JSON.stringify(dato ?? null));

  function buscar(id) {
    const viaje = viajes.find((item) => item.id === id);
    if (!viaje) throw new Error("No encontramos esta publicación.");
    return viaje;
  }

  function buscarSolicitud(viaje, id) {
    const solicitud = viaje.solicitudes.find((item) => item.id === id);
    if (!solicitud) throw new Error("No encontramos esta solicitud.");
    return solicitud;
  }

  // para: "publica" o "responde". Con una base de datos, esto será una notificación.
  function avisar(viaje, para, mensaje) {
    viaje.avisos.unshift({ para, mensaje });
  }

  return {
    async listar() {
      return copia(viajes);
    },

    async obtener(id) {
      return copia(viajes.find((viaje) => viaje.id === id));
    },

    async publicar(datos) {
      const viaje = { ...datos, id: nuevoId(), nombre: "Vos", propia: true, cierre: null, solicitudes: [], avisos: [] };
      viajes.push(viaje);
      return copia(viaje);
    },

    // Pide un lugar en un viaje, u ofrece un traslado a quien lo necesita.
    async responder(id, { nombre, lugares }) {
      const viaje = buscar(id);
      if (!recibeSolicitudes(viaje)) throw new Error("Esta publicación ya no recibe solicitudes.");
      if (lugares > lugaresLibres(viaje)) throw new Error("No quedan tantos lugares.");
      viaje.solicitudes.push({ id: nuevoId(), nombre, lugares, estado: "pendiente" });
      avisar(viaje, "publica", viaje.tipo === "ofrece" ? "Recibiste una solicitud de lugar." : "Un conductor te ofreció traslado.");
    },

    async aceptar(id, idSolicitud) {
      const viaje = buscar(id);
      const solicitud = buscarSolicitud(viaje, idSolicitud);
      if (viaje.cierre || solicitud.estado !== "pendiente") throw new Error("Esta solicitud ya no está pendiente.");
      if (solicitud.lugares > lugaresLibres(viaje)) throw new Error("No quedan lugares suficientes para aceptarla.");
      solicitud.estado = "aceptada";
      avisar(viaje, "responde", "Aceptaron tu solicitud. Ya pueden coordinar en privado.");

      if (viaje.tipo === "necesita") {
        solicitudesCon(viaje, "pendiente").forEach((otra) => { otra.estado = "rechazada"; });
      }
    },

    async rechazar(id, idSolicitud) {
      const viaje = buscar(id);
      const solicitud = buscarSolicitud(viaje, idSolicitud);
      if (solicitud.estado !== "pendiente") throw new Error("Esta solicitud ya no está pendiente.");
      solicitud.estado = "rechazada";
      avisar(viaje, "responde", "Tu solicitud no fue aceptada.");
    },

    // La puede cancelar quien la envió. Si estaba aceptada, el lugar se libera.
    async cancelarSolicitud(id, idSolicitud) {
      const viaje = buscar(id);
      const solicitud = buscarSolicitud(viaje, idSolicitud);
      if (viaje.cierre || !["pendiente", "aceptada"].includes(solicitud.estado)) throw new Error("Esta solicitud ya está cerrada.");
      solicitud.estado = "cancelada";
      avisar(viaje, "publica", "Cancelaron una solicitud.");
    },

    // cierre: "cancelado" o "finalizado".
    async cerrar(id, cierre) {
      const viaje = buscar(id);
      if (viaje.cierre) throw new Error("Esta publicación ya está cerrada.");
      viaje.solicitudes.forEach((solicitud) => {
        const sigueActiva = solicitud.estado === "pendiente" || (cierre === "cancelado" && solicitud.estado === "aceptada");
        if (sigueActiva) solicitud.estado = "cancelada";
      });
      viaje.cierre = cierre;
      avisar(viaje, "responde", cierre === "cancelado" ? "La publicación fue cancelada." : "El viaje se marcó como finalizado.");
    },
  };
})();
