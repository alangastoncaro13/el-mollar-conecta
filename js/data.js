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
    nombre: "Mandados",
    detalle: "Compras, retiros y entregas entre vecinos",
    icono: "shopping-basket",
    color: "arena",
    enlace: null,
  },
  {
    nombre: "Ayuda vecinal",
    detalle: "Ofrecé o solicitá colaboración",
    icono: "handshake",
    color: "verde",
    enlace: null,
  },
  {
    nombre: "Comercios",
    detalle: "Emprendimientos del barrio",
    icono: "store",
    color: "terracota",
    enlace: "emprendimientos.html",
  },
  {
    nombre: "Clasificados",
    detalle: "Compra, venta e intercambios",
    icono: "tag",
    color: "salvia",
    enlace: null,
  },
  {
    nombre: "Actividades",
    detalle: "Eventos, talleres y novedades",
    icono: "calendar",
    color: "marron",
    enlace: null,
  },
];

// destacado: true lo muestra como botón principal.
const NAVEGACION = [
  { nombre: "Inicio", icono: "house", enlace: "./" },
  { nombre: "Explorar", icono: "layout-grid", enlace: null },
  { nombre: "Publicar", icono: "plus", enlace: null, destacado: true },
  { nombre: "Actividad", icono: "message-circle", enlace: null },
  { nombre: "Perfil", icono: "user", enlace: null },
];
