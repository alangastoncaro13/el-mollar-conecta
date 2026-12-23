// Consultas del directorio. La interfaz pide los datos solo a través de estas
// funciones: al sumar una base de datos, se reemplaza su contenido.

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
