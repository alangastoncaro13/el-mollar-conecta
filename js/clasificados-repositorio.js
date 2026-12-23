// Único acceso a los clasificados y a los favoritos.
//
// Hoy es una demostración: todo vive en la memoria de esta pestaña y se borra
// al recargar. No se envía, no se guarda y nadie más lo ve. Para conectar una
// base de datos se reemplaza este archivo y se mantienen los nombres de las
// funciones, que ya son asíncronas. Ver docs/clasificados-base-de-datos.md.

const RepositorioClasificados = (() => {
  let contador = 0;
  const hoy = () => ahoraEnSalta().slice(0, 10);
  const favoritos = new Set();

  const clasificados = EJEMPLOS_CLASIFICADOS.map(({ haceDias, ...ejemplo }) => ({
    estado: "activo",
    propia: false,
    ...ejemplo,
    publicada: sumarDias(hoy(), -haceDias),
  }));

  // Devuelve copias: la página no puede cambiar los datos por su cuenta.
  const copia = (clasificado) => (clasificado
    ? { ...JSON.parse(JSON.stringify(clasificado)), guardado: favoritos.has(clasificado.id) }
    : null);

  function buscarPropia(id) {
    const clasificado = clasificados.find((item) => item.id === id);
    if (!clasificado?.propia) throw new Error("Solo quien publicó puede hacer este cambio.");
    return clasificado;
  }

  function controlar(datos) {
    const motivo = motivoParaNoPublicar(datos, clasificados.filter(({ propia }) => propia));
    if (motivo) throw new Error(motivo);
  }

  return {
    async listar() {
      return clasificados.map(copia);
    },

    async obtener(id) {
      return copia(clasificados.find((clasificado) => clasificado.id === id));
    },

    async publicar(datos) {
      controlar(datos);
      const clasificado = { ...datos, id: `prueba-${contador += 1}`, nombre: "Vos", propia: true, estado: "activo", publicada: hoy() };
      clasificados.push(clasificado);
      return copia(clasificado);
    },

    async editar(id, datos) {
      const clasificado = buscarPropia(id);
      if (esVisible(clasificado)) controlar({ ...datos, id });
      Object.assign(clasificado, datos);
    },

    async cambiarPrecio(id, { precio, moneda }) {
      Object.assign(buscarPropia(id), { precio, moneda });
    },

    // estado: activo, reservado, pausado, vendido o resuelto. Al volver a
    // activar una vencida o ya cerrada, la fecha se renueva.
    async cambiarEstado(id, estado) {
      const clasificado = buscarPropia(id);
      if (estado === "activo") {
        if (!esVisible(clasificado)) controlar(clasificado);
        const vencida = hoy() > sumarDias(clasificado.publicada, LIMITES_CLASIFICADOS.vigencia);
        if (vencida || ["vendido", "resuelto"].includes(clasificado.estado)) clasificado.publicada = hoy();
      }
      clasificado.estado = estado;
    },

    async eliminar(id) {
      clasificados.splice(clasificados.indexOf(buscarPropia(id)), 1);
      favoritos.delete(id);
    },

    // Devuelve true si quedó guardado.
    async alternarFavorito(id) {
      if (!favoritos.delete(id)) favoritos.add(id);
      return favoritos.has(id);
    },
  };
})();
