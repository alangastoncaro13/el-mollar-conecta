// Contenido editable de la pantalla principal.
//
// Para sumar una herramienta o un emprendimiento, copiá un bloque { ... },
// pegalo en la lista y cambiá sus datos. El diseño se acomoda solo.
//
// icono:  un nombre que exista en js/icons.js
// color:  verde, azul, coral, ambar, violeta o turquesa (css/variables.css)
// enlace: la dirección de la página. Con null se muestra como "Próximamente".

const HERRAMIENTAS = [
  { nombre: "Viajes compartidos", icono: "car", color: "azul", enlace: null },
  { nombre: "Mandados", icono: "shopping-basket", color: "ambar", enlace: null },
  { nombre: "Ayuda vecinal", icono: "hand-heart", color: "coral", enlace: null },
  { nombre: "Comercios", icono: "store", color: "verde", enlace: null },
  { nombre: "Clasificados", icono: "tag", color: "violeta", enlace: null },
  { nombre: "Actividades", icono: "calendar-days", color: "turquesa", enlace: null },
];

const EMPRENDIMIENTOS = [
  {
    nombre: "Drugstore El Mollar",
    icono: "store",
    color: "verde",
    rubros: ["Almacén", "Bebidas", "Golosinas y snacks", "Limpieza e higiene"],
    enlace: "https://drugstoremollar1.github.io/",
  },
  {
    nombre: "Soluciones tecnológicas",
    icono: "cpu",
    color: "azul",
    rubros: ["Domótica", "Hidroponía", "Riego automatizado", "Capacitaciones"],
    enlace: null,
  },
];

// destacado: true lo muestra como botón principal.
const NAVEGACION = [
  { nombre: "Inicio", icono: "house", enlace: "./" },
  { nombre: "Explorar", icono: "compass", enlace: null },
  { nombre: "Publicar", icono: "plus", enlace: null, destacado: true },
  { nombre: "Actividad", icono: "activity", enlace: null },
  { nombre: "Perfil", icono: "user", enlace: null },
];
