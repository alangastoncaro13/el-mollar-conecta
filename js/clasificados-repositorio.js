// Único acceso a los clasificados y a los favoritos. Traduce entre lo que guarda
// la base de datos y los nombres que usa la página. Ver docs/clasificados-base-de-datos.md.

const RepositorioClasificados = (() => {
  const aClasificado = (ficha) => ({
    ...datosComunes(ficha),
    tipo: ficha.tipo,
    categoria: ficha.categoria,
    descripcion: ficha.descripcion,
    condicion: ficha.condicion || "",
    precio: ficha.precio,
    moneda: ficha.moneda,
    negociable: ficha.negociable,
    aCambio: ficha.a_cambio || "",
    zona: ficha.zona,
    entregas: ficha.entregas,
    detalles: ficha.detalles,
    estado: ficha.estado,
  });

  const aFicha = ({ aCambio, condicion, moneda, fotos, ...datos }) => ({
    ...datos, a_cambio: aCambio || null, condicion: condicion || null, moneda: moneda || null,
  });

  return {
    async listar() {
      return (await Publicaciones.listar("clasificados")).map(aClasificado);
    },

    async obtener(id) {
      const ficha = await Publicaciones.obtener("clasificados", id);
      return ficha && aClasificado(ficha);
    },

    // Con id, edita. anteriores: rutas de las fotos que tenía. Devuelve el id.
    publicar(datos, { id, anteriores } = {}) {
      return Publicaciones.publicar("clasificados", aFicha(datos), { id, fotos: datos.fotos, anteriores });
    },

    cambiarPrecio: (id, { precio, moneda }) => Publicaciones.cambiarPrecio(id, precio, moneda),
    // estado: activo, reservado, pausado, vendido o resuelto. Al volver a
    // activar una vencida o ya cerrada, la fecha se renueva.
    cambiarEstado: (id, estado) => Publicaciones.cambiarEstado(id, estado),
    // Devuelve true si quedó guardado.
    alternarFavorito: (id, guardado) => Publicaciones.alternarFavorito(id, guardado),
  };
})();
