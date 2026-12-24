// Contenido editable de la pantalla principal.
//
// Los emprendimientos están en js/emprendimientos.js.
//
// Para sumar una herramienta, copiá un bloque { ... },
// pegalo en la lista y cambiá sus datos. El diseño se acomoda solo.
//
// icono:  un nombre que exista en js/icons.js
// color:  oliva, verde, salvia, arena, terracota o marron (css/variables.css)
// enlace: la dirección de la página. Con null se muestra como "Pronto".

const HERRAMIENTAS = [
  {
    nombre: "Viajes compartidos",
    detalle: "Coordiná traslados dentro y fuera del barrio",
    icono: "car-front",
    color: "oliva",
    enlace: "viajes.html",
  },
  {
    nombre: "Ayuda vecinal",
    detalle: "Mandados, préstamos, donaciones y más",
    icono: "handshake",
    color: "verde",
    enlace: "ayuda.html",
  },
  {
    nombre: "Comercios y emprendimientos",
    detalle: "Productos y servicios del barrio",
    icono: "store",
    color: "terracota",
    enlace: "emprendimientos.html",
  },
  {
    nombre: "Clasificados",
    detalle: "Compra, venta e intercambios",
    icono: "tag",
    color: "salvia",
    enlace: "clasificados.html",
  },
  {
    nombre: "Actividades y experiencias",
    detalle: "Encuentros, talleres y grupos",
    icono: "calendar",
    color: "marron",
    enlace: "actividades.html",
  },
];

// destacado: true lo muestra como botón principal.
const NAVEGACION = [
  { nombre: "Inicio", icono: "house", enlace: "./" },
  { nombre: "Explorar", icono: "layout-grid", enlace: "explorar.html" },
  { nombre: "Publicar", icono: "plus", enlace: "publicaciones.html#publicar", destacado: true },
  { nombre: "Actividad", icono: "list-checks", enlace: "mi-actividad.html", contador: "actividad" },
  { nombre: "Mensajes", icono: "message-circle", enlace: "mensajes.html", contador: "mensajes" },
];

// Módulos con publicaciones de vecinos. detalle: la vista de una publicación.
const MODULOS = {
  viajes: { nombre: "Viaje", varios: "Viajes", icono: "car-front", color: "oliva", pagina: "viajes.html", detalle: "publicacion" },
  ayuda: { nombre: "Ayuda vecinal", varios: "Ayuda vecinal", icono: "handshake", color: "verde", pagina: "ayuda.html", detalle: "publicacion" },
  clasificados: { nombre: "Clasificado", varios: "Clasificados", icono: "tag", color: "salvia", pagina: "clasificados.html", detalle: "publicacion" },
  actividades: { nombre: "Actividad", varios: "Actividades", icono: "calendar", color: "marron", pagina: "actividades.html", detalle: "actividad" },
};

function enlacePublicacion(modulo, id) {
  return `${MODULOS[modulo].pagina}#${MODULOS[modulo].detalle}/${id}`;
}
