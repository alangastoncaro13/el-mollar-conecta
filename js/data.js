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
  { nombre: "Explorar", icono: "layout-grid", enlace: null },
  { nombre: "Publicar", icono: "plus", enlace: "publicaciones.html#publicar", destacado: true },
  { nombre: "Mensajes", icono: "message-circle", enlace: "mensajes.html", contador: "mensajes" },
  { nombre: "Perfil", icono: "user", enlace: "perfil.html" },
];
