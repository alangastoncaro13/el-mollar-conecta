// Único acceso a las actividades y los grupos. Traduce entre lo que guarda la
// base de datos y los nombres que usa la página. Ver docs/actividades-base-de-datos.md.

const RepositorioActividades = (() => {
  const aActividad = (ficha) => {
    const comunes = datosComunes(ficha);
    return {
      ...comunes,
      modalidad: ficha.modalidad,
      categoria: ficha.categoria,
      descripcion: ficha.descripcion,
      organizador: { nombre: ficha.organizador, emprendimiento: ficha.emprendimiento_id },
      fecha: ficha.fecha || "",
      desde: horaCorta(ficha.desde),
      hasta: horaCorta(ficha.hasta),
      recurrencia: ficha.frecuencia ? { frecuencia: ficha.frecuencia, dias: ficha.dias, fin: ficha.fin } : null,
      suspendidas: ficha.suspendidas,
      reprogramada: ficha.reprogramada,
      zona: ficha.zona,
      cupo: ficha.cupo,
      publico: ficha.publico,
      requisitos: ficha.requisitos,
      materiales: ficha.materiales,
      arancel: ficha.arancelada ? { precio: ficha.precio, por: ficha.precio_por } : null,
      imagen: comunes.fotos[0] || null,
      novedades: ficha.novedades,
      puntoEncuentro: ficha.punto_encuentro,
      grupo: ficha.estado,
      proximamente: ficha.estado === "proximamente",
      cierre: ["cancelada", "finalizada"].includes(ficha.estado) ? ficha.estado : null,
    };
  };

  const aFicha = ({ recurrencia, arancel, organizador, imagen, fecha, desde, hasta, ...datos }) => ({
    ...datos,
    fecha: fecha || null,
    desde: desde || null,
    hasta: hasta || null,
    frecuencia: recurrencia?.frecuencia || null,
    dias: recurrencia?.dias || [],
    fin: recurrencia?.fin || null,
    arancelada: Boolean(arancel),
    precio: arancel?.precio || null,
    precio_por: arancel?.por || null,
    organizador: organizador.nombre,
    emprendimiento_id: organizador.emprendimiento || null,
  });

  return {
    async listar() {
      return (await Publicaciones.listar("actividades")).map(aActividad);
    },

    async obtener(id) {
      const ficha = await Publicaciones.obtener("actividades", id);
      return ficha && aActividad(ficha);
    },

    // Con id, edita. Si cambia el día o el horario, queda como reprogramada.
    publicar(datos, { id, anteriores } = {}) {
      return Publicaciones.publicar("actividades", aFicha(datos), { id, fotos: datos.imagen ? [datos.imagen] : [], anteriores });
    },

    // Pide participar o, en un grupo, manifiesta interés. Si no hay lugar, queda
    // en la lista de espera.
    participar: (id, { personas = 1, responsable = false }) => Publicaciones.responder(id, personas, responsable),
    aceptar: (solicitud) => Publicaciones.resolver(solicitud, "aceptada"),
    pasarAEspera: (solicitud) => Publicaciones.resolver(solicitud, "espera"),
    rechazar: (solicitud) => Publicaciones.resolver(solicitud, "rechazada"),
    // La cancela quien participa. Si estaba confirmada, libera su lugar.
    cancelarParticipacion: (solicitud) => Publicaciones.cancelarSolicitud(solicitud),
    abrirInscripciones: (id) => Publicaciones.cambiarEstado(id, "abierta"),
    comunicar: (id, mensaje) => Publicaciones.comunicar(id, mensaje),
    // En las recurrentes, suspende solo una fecha.
    suspenderFecha: (id, fecha) => Publicaciones.suspenderFecha(id, fecha),
    // Lo ven solo las personas confirmadas. Vacío lo quita.
    definirPunto: (id, detalle) => Publicaciones.definirPunto(id, detalle),
    // estado: uno de ESTADOS_GRUPO, "cancelada" o "finalizada".
    cambiarEstado: (id, estado) => Publicaciones.cambiarEstado(id, estado),
  };
})();
