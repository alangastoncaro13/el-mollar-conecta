// Lo que comparten los repositorios de Viajes, Ayuda, Clasificados y
// Actividades: leer, publicar, responder, conversar, reportar y las imágenes.
//
// Con ?demo en la dirección no se usa la base de datos: se muestran los ejemplos
// inventados de js/demo.js, con un cartel, y no se puede cambiar nada.

const DEPOSITO_IMAGENES = "publicaciones";
const LADO_IMAGEN = 1600;
const LADO_MINIATURA = 480;
const PESO_MAXIMO_SUBIDA = 780000;

// { ruta, src }. ruta: la del archivo en Storage. src: para mostrarla.
function fotoGuardada(ruta) {
  return { ruta, src: `${SUPABASE.url}/storage/v1/object/public/${DEPOSITO_IMAGENES}/${ruta}` };
}

// Reduce la imagen y la vuelve a dibujar como JPG. Así se pierden los datos
// ocultos del archivo, que pueden incluir la ubicación, y cualquier otra cosa
// que traiga: lo que no es una imagen no se puede dibujar.
async function reducirImagen(archivo, lado) {
  const imagen = await createImageBitmap(archivo).catch(() => { throw new Error("No pudimos leer una de las imágenes. Probá con otra."); });
  const escala = Math.min(1, lado / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.max(1, Math.round(imagen.width * escala));
  lienzo.height = Math.max(1, Math.round(imagen.height * escala));
  const contexto = lienzo.getContext("2d");
  contexto.fillStyle = "#fff";
  contexto.fillRect(0, 0, lienzo.width, lienzo.height);
  contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  imagen.close();
  for (const calidad of [0.82, 0.7, 0.55, 0.4]) {
    const reducida = await new Promise((listo) => { lienzo.toBlob(listo, "image/jpeg", calidad); });
    if (reducida && reducida.size <= PESO_MAXIMO_SUBIDA) return reducida;
  }
  throw new Error("Una de las imágenes es demasiado pesada. Probá con otra.");
}

const Imagenes = {
  // fotos: [{ ruta }] ya guardadas o [{ archivo }] nuevas. Sube las nuevas y
  // devuelve todas las rutas, en orden. Si se reintenta, no las sube otra vez.
  async subir(fotos) {
    const deposito = Conexion.cliente.storage.from(DEPOSITO_IMAGENES);
    const cuenta = await Conexion.idUsuario();
    for (const foto of fotos.filter(({ ruta }) => !ruta)) {
      const ruta = `${cuenta}/${crypto.randomUUID()}.jpg`;
      const [grande, miniatura] = await Promise.all([reducirImagen(foto.archivo, LADO_IMAGEN), reducirImagen(foto.archivo, LADO_MINIATURA)]);
      const propiedades = { contentType: "image/jpeg", cacheControl: "31536000" };
      await Conexion.pedir(deposito.upload(ruta, grande, propiedades));
      await Conexion.pedir(deposito.upload(ruta.replace(".jpg", "-m.jpg"), miniatura, propiedades));
      foto.ruta = ruta;
    }
    return fotos.map(({ ruta }) => ruta);
  },

  // Libera el espacio de las que ya no se usan. Si falla no se avisa: la
  // administración puede borrar después las que quedaron sueltas.
  async borrar(rutas) {
    if (!rutas.length) return;
    await Conexion.cliente.storage.from(DEPOSITO_IMAGENES).remove(rutas.flatMap((ruta) => [ruta, ruta.replace(".jpg", "-m.jpg")])).catch(() => {});
  },
};

const Publicaciones = (() => {
  const DURACION_LISTADO = 60000;
  const POR_PEDIDO = 100;
  const PEDIDOS_MAXIMOS = 5;
  const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
  const listados = new Map();
  let ultimaAbierta = "";

  function cargarDemo() {
    return new Promise((listo, error) => {
      const archivo = document.createElement("script");
      archivo.src = "js/demo.js";
      archivo.onload = () => listo(EJEMPLOS);
      archivo.onerror = () => error(new Error("No pudimos cargar los ejemplos."));
      document.head.append(archivo);
    });
  }
  const ejemplos = ES_DEMO ? cargarDemo() : null;

  // De a POR_PEDIDO, de la más nueva a la más vieja.
  async function pedirListado(modulo) {
    const publicaciones = [];
    for (let pedido = 0; pedido < PEDIDOS_MAXIMOS; pedido += 1) {
      const parte = await Conexion.llamar("publicaciones_de", { p_modulo: modulo, p_desde: pedido * POR_PEDIDO });
      publicaciones.push(...parte);
      if (parte.length < POR_PEDIDO) break;
    }
    return publicaciones;
  }

  // Toda operación que cambia algo pasa por acá.
  async function cambiar(funcion, datos) {
    if (ES_DEMO) throw new Error("Son ejemplos: en la demostración no se guarda ni se envía nada.");
    const resultado = await Conexion.llamar(funcion, datos);
    listados.clear();
    return resultado;
  }

  return {
    // El listado se conserva un minuto: filtrar no vuelve a pedirlo.
    async listar(modulo) {
      if (ES_DEMO) return (await ejemplos)[modulo];
      const anterior = listados.get(modulo);
      if (anterior && Date.now() - anterior.pedido < DURACION_LISTADO) return anterior.datos;
      const nuevo = { pedido: Date.now(), datos: pedirListado(modulo) };
      listados.set(modulo, nuevo);
      nuevo.datos.catch(() => listados.delete(modulo));
      return nuevo.datos;
    },

    async obtener(modulo, id) {
      if (ES_DEMO) return (await ejemplos)[modulo].find((ficha) => ficha.id === id) || null;
      if (!ID.test(id)) return null;
      const [ficha = null] = await Conexion.llamar("publicaciones_de", { p_modulo: modulo, p_id: id });
      ultimaAbierta = JSON.stringify(ficha);
      return ficha;
    },

    // Si la publicación abierta ya no es como la que se está mostrando.
    async cambioLaAbierta(modulo, id) {
      const mostrada = ultimaAbierta;
      return JSON.stringify(await this.obtener(modulo, id)) !== mostrada;
    },

    mias() {
      return Conexion.llamar("mis_publicaciones");
    },

    // fotos: undefined si el módulo no lleva. anteriores: rutas que tenía.
    // Devuelve el id.
    async publicar(modulo, datos, { id = null, fotos, anteriores = [] } = {}) {
      if (ES_DEMO) return cambiar();
      const imagenes = fotos && await Imagenes.subir(fotos);
      const publicada = await cambiar("publicar", { p_modulo: modulo, p_datos: { ...datos, imagenes }, p_id: id });
      if (imagenes) await Imagenes.borrar(anteriores.filter((ruta) => !imagenes.includes(ruta)));
      return publicada;
    },

    async eliminar(id) {
      await Imagenes.borrar(await cambiar("eliminar_publicacion", { p_id: id }));
    },

    responder: (id, cantidad = 1, adulto = false) => cambiar("responder", { p_publicacion: id, p_cantidad: cantidad, p_adulto: adulto }),
    // estado: "aceptada", "rechazada" o "espera".
    resolver: (solicitud, estado) => cambiar("resolver_solicitud", { p_solicitud: solicitud, p_estado: estado }),
    // Saca a alguien que ya había sido aceptado.
    quitarParticipante: (solicitud) => cambiar("quitar_participante", { p_solicitud: solicitud }),
    cancelarSolicitud: (solicitud) => cambiar("cancelar_solicitud", { p_solicitud: solicitud }),
    cambiarEstado: (id, estado) => cambiar("cambiar_estado", { p_id: id, p_estado: estado }),
    cambiarPrecio: (id, precio, moneda) => cambiar("cambiar_precio", { p_id: id, p_precio: precio, p_moneda: moneda }),
    archivar: (id, archivar) => cambiar("archivar_publicacion", { p_id: id, p_archivar: archivar }),
    comunicar: (id, mensaje) => cambiar("comunicar_novedad", { p_id: id, p_mensaje: mensaje }),
    suspenderFecha: (id, fecha) => cambiar("suspender_fecha", { p_id: id, p_fecha: fecha }),
    definirPunto: (id, detalle) => cambiar("definir_punto_encuentro", { p_id: id, p_detalle: detalle }),

    // Devuelve true si quedó guardado.
    async alternarFavorito(id, guardado) {
      if (ES_DEMO) return cambiar();
      const favoritos = Conexion.tabla("favoritos");
      await Conexion.pedir(guardado ? favoritos.delete().eq("publicacion_id", id) : favoritos.insert({ publicacion_id: id }));
      listados.clear();
      return !guardado;
    },

    // Devuelve el id de la conversación. con: la cuenta a la que escribe quien publicó.
    escribir: (texto, { publicacion = null, emprendimiento = null, con = null }) => cambiar("iniciar_conversacion", {
      p_texto: texto, p_publicacion: publicacion, p_emprendimiento: emprendimiento, p_con: con,
    }),

    // sobre: "publicacion", "persona", "emprendimiento" o "conversacion".
    reportar: (sobre, motivo, detalle, { publicacion = null, emprendimiento = null, conversacion = null }) => cambiar("reportar", {
      p_sobre: sobre, p_motivo: motivo, p_detalle: detalle, p_publicacion: publicacion, p_emprendimiento: emprendimiento, p_conversacion: conversacion,
    }),
  };
})();

// Lo que las cuatro fichas tienen igual, con los nombres que usa la página.
function datosComunes(ficha) {
  return {
    id: ficha.id,
    modulo: ficha.modulo,
    titulo: ficha.titulo,
    autor: ficha.autor_id,
    nombre: ficha.propia ? "Vos" : ficha.nombre,
    propia: ficha.propia,
    publicada: ficha.publicada,
    guardado: ficha.guardado,
    archivada: ficha.archivada,
    oculta: ficha.oculta,
    motivoOculta: ficha.motivo_oculta,
    cambiosPedidos: ficha.cambios_pedidos,
    fotos: ficha.fotos || ficha.imagenes.map(fotoGuardada),
    // Todos ven las cantidades. La lista tiene solo la solicitud propia, o
    // todas si es quien publicó.
    cantidades: ficha.cantidades,
    solicitudes: ficha.solicitudes.map(({ autor_id: autor, ...solicitud }) => ({ ...solicitud, autor })),
  };
}

function solicitudPropia({ solicitudes }) {
  return solicitudes.findLast(({ propia }) => propia);
}

function solicitudActiva(publicacion) {
  const propia = solicitudPropia(publicacion);
  return propia && !["rechazada", "cancelada"].includes(propia.estado) ? propia : null;
}

function horaCorta(hora) {
  return hora ? hora.slice(0, 5) : "";
}
