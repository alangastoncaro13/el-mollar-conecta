// Único acceso a las publicaciones y respuestas de Ayuda vecinal.
//
// Hoy es una demostración: todo vive en la memoria de esta pestaña y se borra
// al recargar. No se envía, no se guarda y nadie más lo ve. Para conectar una
// base de datos se reemplaza este archivo y se mantienen los nombres de las
// funciones, que ya son asíncronas. Ver docs/ayuda-base-de-datos.md.

const RepositorioAyuda = (() => {
  let contador = 0;
  const nuevoId = () => `prueba-${contador += 1}`;
  const hoy = () => ahoraEnSalta().slice(0, 10);

  const publicaciones = EJEMPLOS_AYUDA.map(({ haceDias, enDias, ...ejemplo }) => ({
    cierre: null,
    ...ejemplo,
    publicada: sumarDias(hoy(), -haceDias),
    fecha: enDias === undefined ? "" : sumarDias(hoy(), enDias),
    imagen: "",
    propia: false,
    avisos: [],
  }));

  // Devuelve copias: la página no puede cambiar los datos por su cuenta.
  const copia = (dato) => JSON.parse(JSON.stringify(dato ?? null));

  function buscar(id) {
    const publicacion = publicaciones.find((item) => item.id === id);
    if (!publicacion) throw new Error("No encontramos esta publicación.");
    return publicacion;
  }

  function buscarRespuesta(publicacion, id, estados) {
    const respuesta = publicacion.respuestas.find((item) => item.id === id);
    if (!respuesta) throw new Error("No encontramos esta respuesta.");
    if (publicacion.cierre || !estados.includes(respuesta.estado)) throw new Error("Esta respuesta ya está cerrada.");
    return respuesta;
  }

  // para: "publica" o "responde". Con una base de datos, esto será una notificación.
  function avisar(publicacion, para, mensaje) {
    publicacion.avisos.unshift({ para, mensaje });
  }

  return {
    async listar() {
      return copia(publicaciones);
    },

    async obtener(id) {
      return copia(publicaciones.find((publicacion) => publicacion.id === id));
    },

    async publicar(datos) {
      const publicacion = { ...datos, id: nuevoId(), nombre: "Vos", publicada: hoy(), propia: true, cierre: null, respuestas: [], avisos: [] };
      publicaciones.push(publicacion);
      return copia(publicacion);
    },

    // Ofrece ayuda a quien la necesita, o pide la colaboración ofrecida.
    async responder(id, { nombre }) {
      const publicacion = buscar(id);
      if (!recibeRespuestas(publicacion)) throw new Error("Esta publicación ya no recibe respuestas.");
      publicacion.respuestas.push({ id: nuevoId(), nombre, estado: "pendiente" });
      avisar(publicacion, "publica", publicacion.tipo === "necesita" ? "Un vecino te ofreció ayuda." : "Un vecino pidió tu colaboración.");
    },

    // Las demás respuestas siguen pendientes, por si esta se cancela.
    async aceptar(id, idRespuesta) {
      const publicacion = buscar(id);
      const respuesta = buscarRespuesta(publicacion, idRespuesta, ["pendiente"]);
      if (respuestaCon(publicacion, "aceptada")) throw new Error("Ya estás coordinando con otra persona.");
      respuesta.estado = "aceptada";
      avisar(publicacion, "responde", "Aceptaron tu respuesta. Ya pueden coordinar en privado.");
    },

    async rechazar(id, idRespuesta) {
      const publicacion = buscar(id);
      buscarRespuesta(publicacion, idRespuesta, ["pendiente"]).estado = "rechazada";
      avisar(publicacion, "responde", "Tu respuesta no fue aceptada.");
    },

    // La puede cancelar quien la envió, aunque ya esté aceptada.
    async cancelarRespuesta(id, idRespuesta) {
      const publicacion = buscar(id);
      buscarRespuesta(publicacion, idRespuesta, ["pendiente", "aceptada"]).estado = "cancelada";
      avisar(publicacion, "publica", "Un vecino canceló su respuesta.");
    },

    // cierre: "resuelto" o "cancelado".
    async cerrar(id, cierre) {
      const publicacion = buscar(id);
      if (publicacion.cierre) throw new Error("Esta publicación ya está cerrada.");
      const habiaRespuestas = publicacion.respuestas.some(({ estado }) => ["pendiente", "aceptada"].includes(estado));
      publicacion.respuestas.forEach((respuesta) => {
        const sigueActiva = respuesta.estado === "pendiente" || (cierre === "cancelado" && respuesta.estado === "aceptada");
        if (sigueActiva) respuesta.estado = "cancelada";
      });
      publicacion.cierre = cierre;
      if (habiaRespuestas) avisar(publicacion, "responde", cierre === "resuelto" ? "La publicación se marcó como resuelta." : "La publicación fue cancelada.");
    },
  };
})();
