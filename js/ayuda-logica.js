// Reglas de Ayuda vecinal. Son funciones puras: no tocan la página ni guardan
// nada. Sirven para mostrar; la base de datos aplica las mismas y es la que
// decide (supabase/migrations).

function categoriaAyuda(id) {
  return CATEGORIAS_AYUDA.find((categoria) => categoria.id === id);
}

// El estado no se guarda: sale del cierre y de las respuestas.
function estadoDeAyuda(publicacion) {
  if (publicacion.cierre) return publicacion.cierre;
  if (publicacion.cantidades.aceptada) return "coordinacion";
  return publicacion.cantidades.pendiente ? "pendiente" : "disponible";
}

// Vence al pasar su plazo. Sin plazo, a los VIGENCIA_AYUDA días de publicada.
function ayudaVencida(publicacion, hoy = ahoraEnSalta().slice(0, 10)) {
  const tienePlazo = publicacion.fecha && !categoriaAyuda(publicacion.categoria).fechaPasada;
  return hoy > (tienePlazo ? publicacion.fecha : sumarDias(publicacion.publicada, VIGENCIA_AYUDA));
}

// Se coordina con una persona por vez.
function recibeRespuestas(publicacion) {
  return ["disponible", "pendiente"].includes(estadoDeAyuda(publicacion)) && !ayudaVencida(publicacion)
    && !publicacion.archivada && !publicacion.oculta;
}

// Sin elegir un estado quedan afuera las cerradas y las vencidas; las archivadas
// y las ocultas, siempre. Las más
// nuevas van primero y las que ya están en coordinación, al final.
function filtrarAyuda(publicaciones, { categoria = "", tipo = "", estado = "" } = {}) {
  const enCoordinacion = (publicacion) => estadoDeAyuda(publicacion) === "coordinacion";
  return publicaciones
    .filter(({ archivada, oculta }) => !archivada && !oculta)
    .filter((publicacion) => !estado || estadoDeAyuda(publicacion) === estado)
    .filter((publicacion) => (publicacion.cierre ? Boolean(estado) : enCoordinacion(publicacion) || !ayudaVencida(publicacion)))
    .filter((publicacion) => !tipo || publicacion.tipo === tipo)
    .filter((publicacion) => !categoria || publicacion.categoria === categoria)
    .sort((a, b) => enCoordinacion(a) - enCoordinacion(b) || b.publicada.localeCompare(a.publicada));
}
