// Contenido editable de la pantalla principal.
//
// Los emprendimientos están en js/emprendimientos.js.
//
// Para sumar una herramienta, copiá un bloque { ... },
// pegalo en la lista y cambiá sus datos. El diseño se acomoda solo.
//
// icono:  un nombre que exista en js/icons.js
// enlace: la dirección de la página. Con null se muestra como "Pronto".

const HERRAMIENTAS = [
  {
    nombre: "Viajes compartidos",
    icono: "car-front",
    enlace: "viajes.html",
  },
  {
    nombre: "Ayuda vecinal",
    icono: "users",
    enlace: "ayuda.html",
  },
  {
    nombre: "Emprendimientos",
    icono: "store",
    enlace: "emprendimientos.html",
  },
  {
    nombre: "Clasificados",
    icono: "tag",
    enlace: "clasificados.html",
  },
  {
    nombre: "Actividades",
    icono: "calendar",
    enlace: "actividades.html",
  },
];

// lateral: true solo en el menú de computadora. En celulares están en el encabezado.
const NAVEGACION = [
  { nombre: "Inicio", icono: "house", enlace: "./" },
  { nombre: "Explorar", icono: "search", enlace: "explorar.html" },
  { nombre: "Publicar", icono: "square-plus", enlace: "publicaciones.html#publicar" },
  { nombre: "Actividad", icono: "list-checks", enlace: "mi-actividad.html", contador: "actividad" },
  { nombre: "Mensajes", icono: "message-circle", enlace: "mensajes.html", contador: "mensajes", lateral: true },
  { nombre: "Notificaciones", icono: "bell", enlace: "notificaciones.html", contador: "notificaciones", lateral: true },
  { nombre: "Perfil", icono: "user", enlace: "perfil.html" },
];

// Módulos con publicaciones de vecinos. detalle: la vista de una publicación.
const MODULOS = {
  viajes: { nombre: "Viaje", varios: "Viajes", icono: "car-front", color: "oliva", pagina: "viajes.html", detalle: "publicacion" },
  ayuda: { nombre: "Ayuda vecinal", varios: "Ayuda vecinal", icono: "users", color: "verde", pagina: "ayuda.html", detalle: "publicacion" },
  clasificados: { nombre: "Clasificado", varios: "Clasificados", icono: "tag", color: "salvia", pagina: "clasificados.html", detalle: "publicacion" },
  actividades: { nombre: "Actividad", varios: "Actividades", icono: "calendar", color: "marron", pagina: "actividades.html", detalle: "actividad" },
};

function enlacePublicacion(modulo, id) {
  return `${MODULOS[modulo].pagina}#${MODULOS[modulo].detalle}/${id}`;
}
