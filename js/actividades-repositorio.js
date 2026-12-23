// Único acceso a las actividades, los grupos y las solicitudes.
//
// Hoy es una demostración: todo vive en la memoria de esta pestaña y se borra
// al recargar. No se envía, no se guarda y nadie más lo ve. Para conectar una
// base de datos se reemplaza este archivo y se mantienen los nombres de las
// funciones, que ya son asíncronas. Ver docs/actividades-base-de-datos.md.

const RepositorioActividades = (() => {
  let contador = 0;
  const nuevoId = () => `prueba-${contador += 1}`;
  const hoy = () => ahoraEnSalta().slice(0, 10);

  const BASE = {
    propia: false, fecha: "", desde: "", hasta: "", cupo: null, recurrencia: null, arancel: null, imagen: null,
    requisitos: "", materiales: "", cierre: null, reprogramada: false, proximamente: false,
  };

  function fechaDeEjemplo(enDias, diaSemana) {
    if (enDias === undefined) return "";
    const fecha = sumarDias(hoy(), enDias);
    return diaSemana === undefined ? fecha : sumarDias(fecha, (diaSemana - numeroDeDia(fecha) + 7) % 7);
  }

  const actividades = EJEMPLOS_ACTIVIDADES.map(({ enDias, diaSemana, novedades = [], solicitudes, ...ejemplo }) => ({
    ...BASE,
    ...ejemplo,
    fecha: fechaDeEjemplo(enDias, diaSemana),
    solicitudes: solicitudes.map((solicitud) => ({ ...solicitud, id: nuevoId() })),
    novedades: novedades.map((mensaje) => ({ fecha: hoy(), mensaje })),
    suspendidas: [],
    avisos: [],
  }));

  // Devuelve copias: la página no puede cambiar los datos por su cuenta.
  const copia = (dato) => JSON.parse(JSON.stringify(dato ?? null));

  function buscar(id) {
    const actividad = actividades.find((item) => item.id === id);
    if (!actividad) throw new Error("No encontramos esta actividad.");
    return actividad;
  }

  function buscarVigente(id) {
    const actividad = buscar(id);
    if (!esGrupo(actividad) && estaArchivada(actividad)) throw new Error("Esta actividad ya está cerrada.");
    return actividad;
  }

  function buscarSolicitud(actividad, id, estados) {
    const solicitud = actividad.solicitudes.find((item) => item.id === id);
    if (!solicitud || !estados.includes(solicitud.estado)) throw new Error("Esta solicitud ya cambió.");
    return solicitud;
  }

  // para: "publica" o "responde". Con una base de datos, esto será una notificación.
  function avisar(actividad, para, mensaje) {
    actividad.avisos.unshift({ para, mensaje });
  }

  function avisarLugarLibre(actividad) {
    const [primera] = solicitudesEn(actividad, "espera");
    if (primera && lugaresDisponibles(actividad)) avisar(actividad, "publica", `Hay lugar. ${primera.nombre} sigue en la lista de espera.`);
  }

  const horario = ({ fecha, desde, hasta, recurrencia }) => JSON.stringify([fecha, desde, hasta, recurrencia]);

  return {
    async listar() {
      return copia(actividades);
    },

    async obtener(id) {
      return copia(actividades.find((actividad) => actividad.id === id));
    },

    async publicar(datos) {
      const actividad = {
        ...BASE, ...datos, id: nuevoId(), propia: true, solicitudes: [], novedades: [], suspendidas: [], avisos: [],
        grupo: esGrupo(datos) ? "buscando" : undefined,
      };
      actividades.push(actividad);
      return copia(actividad);
    },

    // Si cambia el día o el horario, la actividad queda como reprogramada.
    async editar(id, datos) {
      const actividad = buscarVigente(id);
      if (!actividad.propia) throw new Error("Solo quien organiza puede hacer este cambio.");
      const confirmados = cantidadDePersonas(actividad);
      if (datos.cupo && datos.cupo < confirmados) throw new Error(`Ya hay ${plural(confirmados, "persona confirmada", "personas confirmadas")}: el cupo no puede ser menor.`);
      const cambiaHorario = horario(actividad) !== horario(datos);
      Object.assign(actividad, datos);
      if (cambiaHorario) {
        actividad.suspendidas = [];
        actividad.reprogramada = !esGrupo(actividad);
      }
      avisar(actividad, "responde", cambiaHorario ? "Cambió el día o el horario. Revisá si podés ir." : "Hay cambios en la información de la actividad.");
      avisarLugarLibre(actividad);
    },

    // Pide participar o, en un grupo, manifiesta interés.
    async participar(id, { nombre, personas = 1 }) {
      const actividad = buscar(id);
      if (!recibeParticipantes(actividad)) throw new Error("Esta actividad no recibe participantes en este momento.");
      let estado = "pendiente";
      if (esGrupo(actividad)) estado = "interesada";
      else if (vaAListaDeEspera(actividad, personas)) estado = "espera";
      actividad.solicitudes.push({ id: nuevoId(), nombre, personas, estado });
      avisar(actividad, "publica", {
        pendiente: "Recibiste una solicitud para participar.",
        espera: "Alguien se sumó a la lista de espera.",
        interesada: "A un vecino le interesa tu grupo.",
      }[estado]);
    },

    async aceptar(id, idSolicitud) {
      const actividad = buscarVigente(id);
      const solicitud = buscarSolicitud(actividad, idSolicitud, ["pendiente", "espera"]);
      if (solicitud.personas > lugaresDisponibles(actividad)) throw new Error("No quedan lugares suficientes. Podés pasarla a la lista de espera.");
      solicitud.estado = "aceptada";
      avisar(actividad, "responde", "Confirmaron tu lugar.");
    },

    async pasarAEspera(id, idSolicitud) {
      const actividad = buscarVigente(id);
      buscarSolicitud(actividad, idSolicitud, ["pendiente"]).estado = "espera";
      avisar(actividad, "responde", "Quedaste en la lista de espera.");
    },

    async rechazar(id, idSolicitud) {
      const actividad = buscarVigente(id);
      buscarSolicitud(actividad, idSolicitud, ["pendiente", "espera"]).estado = "rechazada";
      avisar(actividad, "responde", "Tu solicitud no fue aceptada.");
    },

    // La cancela quien participa. Si estaba confirmada, libera su lugar.
    async cancelarParticipacion(id, idSolicitud) {
      const actividad = buscarVigente(id);
      buscarSolicitud(actividad, idSolicitud, ["pendiente", "espera", "aceptada", "interesada"]).estado = "cancelada";
      avisar(actividad, "publica", esGrupo(actividad) ? "Un vecino dejó el grupo." : "Un vecino canceló su participación.");
      avisarLugarLibre(actividad);
    },

    async abrirInscripciones(id) {
      buscarVigente(id).proximamente = false;
    },

    async comunicar(id, mensaje) {
      const actividad = buscarVigente(id);
      actividad.novedades.unshift({ fecha: hoy(), mensaje });
      avisar(actividad, "responde", `Novedad: ${mensaje}`);
    },

    // En las recurrentes, suspende solo la próxima fecha.
    async suspenderProxima(id) {
      const actividad = buscarVigente(id);
      const fecha = proximaFecha(actividad);
      if (!fecha) throw new Error("No hay una próxima fecha.");
      actividad.suspendidas.push(fecha);
      avisar(actividad, "responde", `Se suspende el encuentro del ${fechaCorta(fecha)}.`);
    },

    // estado: uno de ESTADOS_GRUPO.
    async cambiarGrupo(id, estado) {
      const actividad = buscar(id);
      actividad.grupo = estado;
      avisar(actividad, "responde", `El grupo cambió de estado: ${ESTADOS_GRUPO[estado].nombre}.`);
    },

    // cierre: "cancelada" o "finalizada".
    async cerrar(id, cierre) {
      const actividad = buscarVigente(id);
      actividad.cierre = cierre;
      actividad.solicitudes.forEach((solicitud) => {
        const sigueActiva = ["pendiente", "espera"].includes(solicitud.estado) || (cierre === "cancelada" && solicitud.estado === "aceptada");
        if (sigueActiva) solicitud.estado = "cancelada";
      });
      avisar(actividad, "responde", cierre === "cancelada" ? "La actividad se canceló." : "La actividad terminó. ¡Gracias por participar!");
    },
  };
})();
