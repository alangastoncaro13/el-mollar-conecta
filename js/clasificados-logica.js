// Reglas de Clasificados. Son funciones puras: no tocan la página ni guardan
// nada. La futura base de datos debe aplicar estas mismas reglas.

function categoriaClasificado(id) {
  return CATEGORIAS_CLASIFICADOS.find((categoria) => categoria.id === id);
}

// Las que siguen a la vista vencen a los LIMITES_CLASIFICADOS.vigencia días.
function estadoDeClasificado({ estado, publicada }, hoy = ahoraEnSalta().slice(0, 10)) {
  const vence = ["activo", "reservado"].includes(estado) && hoy > sumarDias(publicada, LIMITES_CLASIFICADOS.vigencia);
  return vence ? "vencido" : estado;
}

function esVisible(clasificado) {
  return ["activo", "reservado"].includes(estadoDeClasificado(clasificado));
}

function precioLegible({ tipo, precio, moneda }) {
  if (!precio) return { vendo: "Consultar precio", busco: "A acordar", intercambio: "Intercambio", regalo: "Gratis" }[tipo];
  const importe = `${MONEDAS[moneda].simbolo} ${precio.toLocaleString("es-AR")}`;
  return tipo === "busco" ? `Hasta ${importe}` : importe;
}

// Los precios solo se comparan dentro de una misma moneda y entre productos en
// venta: el máximo que ofrece quien busca no es un precio.
function filtrarClasificados(clasificados, {
  busqueda = "", categoria = "", tipo = "", condicion = "", dias = "",
  moneda = "", minimo = "", maximo = "", orden = "recientes",
} = {}) {
  const palabras = normalizar(busqueda).split(/\s+/).filter(Boolean);
  const desde = dias && sumarDias(ahoraEnSalta().slice(0, 10), 1 - Number(dias));
  const comparaPrecios = Boolean(moneda) && Boolean(minimo || maximo || orden !== "recientes");

  const coincide = (clasificado) => {
    const contenido = normalizar([
      clasificado.titulo,
      clasificado.descripcion,
      clasificado.aCambio,
      categoriaClasificado(clasificado.categoria).nombre,
      ...Object.values(clasificado.detalles),
    ].filter(Boolean).join(" "));
    return palabras.every((palabra) => contenido.includes(palabra));
  };

  const porFecha = (a, b) => b.publicada.localeCompare(a.publicada);
  const porPrecio = (a, b) => (orden === "mayor" ? b.precio - a.precio : a.precio - b.precio);

  return clasificados
    .filter(esVisible)
    .filter(coincide)
    .filter((clasificado) => !categoria || clasificado.categoria === categoria)
    .filter((clasificado) => !tipo || clasificado.tipo === tipo)
    .filter((clasificado) => !condicion || clasificado.condicion === condicion)
    .filter((clasificado) => !desde || clasificado.publicada >= desde)
    .filter((clasificado) => !moneda || (clasificado.precio && clasificado.moneda === moneda))
    .filter((clasificado) => !comparaPrecios || clasificado.tipo === "vendo")
    .filter((clasificado) => !comparaPrecios || !minimo || clasificado.precio >= Number(minimo))
    .filter((clasificado) => !comparaPrecios || !maximo || clasificado.precio <= Number(maximo))
    .sort((a, b) => (comparaPrecios && orden !== "recientes" ? porPrecio(a, b) : 0) || porFecha(a, b));
}

// Primer control de contenido. Son señales simples: no reemplazan los reportes
// ni la revisión de una persona. Se busca sobre el texto sin acentos.
const PRODUCTOS_PROHIBIDOS = [
  {
    nombre: "armas o municiones",
    patron: /\b(armas? de fuego|revolver(es)?|escopetas?|carabinas?|municion(es)?|explosivos?)\b|\bpistolas?\b(?! (de|para) (calor|pintar|pintura|silicona|encolar|agua|riego|juguete|soldar|engrasar))/,
  },
  { nombre: "medicamentos", patron: /\b(medicamentos?|antibioticos?|psicofarmacos?|ansioliticos?|clonazepam|alprazolam|tramadol|misoprostol)\b/ },
  { nombre: "animales", patron: /(?<!\b(para|de|del|para mi|para tu) )\b(cachorr[oa]s?|perrit[oa]s?|gatit[oa]s?|pollit[oa]s?|gallinas?|conejos?)\b/ },
  { nombre: "productos falsificados", patron: /\b(falsificad[oa]s?|truch[oa]s? de marca|replicas? de marca)\b/ },
];

function productoProhibido(valor) {
  const encontrado = PRODUCTOS_PROHIBIDOS.find(({ patron }) => patron.test(normalizar(valor)));
  return encontrado ? `Parece una publicación de ${encontrado.nombre}, que no están permitidos. Si no lo es, describilo con otras palabras.` : "";
}

// Repetidos y exceso de publicaciones. Devuelve el motivo o "".
function motivoParaNoPublicar(datos, propias) {
  const vigentes = propias.filter((clasificado) => clasificado.id !== datos.id && esVisible(clasificado));
  if (vigentes.some(({ tipo, titulo }) => tipo === datos.tipo && normalizar(titulo) === normalizar(datos.titulo))) {
    return "Ya tenés una publicación activa con este título. Podés editarla desde Mis clasificados.";
  }
  if (vigentes.length >= LIMITES_CLASIFICADOS.activas) {
    return `Llegaste a ${LIMITES_CLASIFICADOS.activas} publicaciones activas. Si vendés en forma habitual, tu lugar es el directorio de emprendimientos.`;
  }
  return "";
}
