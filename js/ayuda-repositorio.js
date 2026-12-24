// Único acceso a las publicaciones de Ayuda vecinal. Traduce entre lo que guarda
// la base de datos y los nombres que usa la página. Ver docs/ayuda-base-de-datos.md.

const RepositorioAyuda = (() => {
  const aPublicacion = (ficha) => ({
    ...datosComunes(ficha),
    tipo: ficha.tipo,
    categoria: ficha.categoria,
    descripcion: ficha.descripcion,
    fecha: ficha.fecha || "",
    zona: ficha.zona,
    observaciones: ficha.observaciones,
    detalles: ficha.detalles,
    cierre: ficha.estado === "abierta" ? null : ficha.estado,
  });

  return {
    async listar() {
      return (await Publicaciones.listar("ayuda")).map(aPublicacion);
    },

    async obtener(id) {
      const ficha = await Publicaciones.obtener("ayuda", id);
      return ficha && aPublicacion(ficha);
    },

    // Con id, edita. anteriores: rutas de las imágenes que tenía. Devuelve el id.
    publicar({ fotos, fecha, ...datos }, { id, anteriores } = {}) {
      return Publicaciones.publicar("ayuda", { ...datos, fecha: fecha || null }, { id, fotos, anteriores });
    },

    // Ofrece ayuda a quien la necesita, o pide la colaboración ofrecida.
    responder: (id) => Publicaciones.responder(id),
    aceptar: (respuesta) => Publicaciones.resolver(respuesta, "aceptada"),
    rechazar: (respuesta) => Publicaciones.resolver(respuesta, "rechazada"),
    cancelarRespuesta: (respuesta) => Publicaciones.cancelarSolicitud(respuesta),
    // cierre: "resuelto" o "cancelado".
    cerrar: (id, cierre) => Publicaciones.cambiarEstado(id, cierre),
  };
})();
