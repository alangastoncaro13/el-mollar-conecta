// Consultas del directorio. Los datos vienen de la base; los de
// js/emprendimientos.js quedan como respaldo para cuando no responde.

// Imágenes de ejemplo, mientras el emprendimiento no suba una foto propia.
const ILUSTRACIONES = Object.fromEntries(EMPRENDIMIENTOS.filter(({ portadaIlustrativa }) => portadaIlustrativa).map(({ id, portada }) => [id, portada]));

const Directorio = {
  // Reemplaza las listas por las de la base. Nunca falla: sin conexión, el sitio
  // sigue mostrando el respaldo.
  async cargar() {
    if (ES_DEMO) return;
    try {
      const [categorias, emprendimientos] = await Promise.all([
        Conexion.pedir(Conexion.tabla("categorias").select("id, nombre, icono, color, activa").eq("modulo", "emprendimientos").order("nombre")),
        Conexion.llamar("emprendimientos_publicos"),
      ]);
      CATEGORIAS.splice(0, CATEGORIAS.length, ...categorias);
      EMPRENDIMIENTOS.splice(0, EMPRENDIMIENTOS.length, ...emprendimientos.map((ficha) => this.aEmprendimiento(ficha)));
    } catch (error) {
      console.error(error);
    }
  },

  // De los nombres de la base a los de la página. Lo vacío se quita.
  aEmprendimiento({ proxima_apertura: proximaApertura, recibe_consultas: recibeConsultas, portada, ...datos }) {
    const emprendimiento = { ...datos, proximaApertura, recibeConsultas, portada: portada ? fotoGuardada(portada).src : ILUSTRACIONES[datos.id] || null, portadaIlustrativa: !portada && datos.id in ILUSTRACIONES };
    return Object.fromEntries(Object.entries(emprendimiento).filter(([, valor]) => valor !== null));
  },
};

// Pasa a minúsculas y quita acentos: "Hidroponía" y "hidroponia" son iguales.
function normalizar(valor) {
  return String(valor).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function buscarCategoria(id) {
  return CATEGORIAS.find((categoria) => categoria.id === id);
}

function buscarEmprendimiento(id) {
  return EMPRENDIMIENTOS.find((emprendimiento) => emprendimiento.id === id);
}

// Devuelve los que contienen todas las palabras buscadas, en orden alfabético
// para que ninguno tenga prioridad. Con descendente: true van de la Z a la A.
function filtrarEmprendimientos({ busqueda = "", categoria = "", descendente = false } = {}) {
  const palabras = normalizar(busqueda).split(/\s+/).filter(Boolean);

  return EMPRENDIMIENTOS
    .filter((emprendimiento) => {
      if (categoria && emprendimiento.categoria !== categoria) return false;
      const contenido = normalizar([
        emprendimiento.nombre,
        buscarCategoria(emprendimiento.categoria)?.nombre,
        emprendimiento.resumen,
        emprendimiento.descripcion,
        ...(emprendimiento.ofrece || []),
      ].filter(Boolean).join(" "));
      return palabras.every((palabra) => contenido.includes(palabra));
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es") * (descendente ? -1 : 1));
}

// Dirección de la ficha dentro del sitio.
function enlaceFicha({ id }) {
  return `emprendimiento.html?id=${encodeURIComponent(id)}`;
}
