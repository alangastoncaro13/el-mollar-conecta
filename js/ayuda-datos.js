// Datos de Ayuda vecinal. Acá no hay nada de diseño ni de lógica.
//
// Para sumar una categoría, copiá un bloque de CATEGORIAS_AYUDA y cambiá sus
// datos: aparece sola en el filtro y en el formulario.
//
// icono:  un nombre que exista en js/icons.js
// color:  oliva, verde, salvia, arena, terracota o marron (css/variables.css)
// fecha:  opcional. Texto con el que el formulario pide la fecha.
// fechaTarjeta: cómo empieza la fecha en la tarjeta, por ejemplo "Para el".
// fechaPasada: true si la fecha es de algo que ya ocurrió.
// campos: opcional. Campos propios de la categoría, definidos en CAMPOS_AYUDA.

const CATEGORIAS_AYUDA = [
  { id: "mandados", nombre: "Mandados y favores", icono: "shopping-basket", color: "arena", fecha: "¿Para cuándo?", fechaTarjeta: "Para el", campos: ["lugar"] },
  { id: "herramientas", nombre: "Préstamo de herramientas", icono: "wrench", color: "marron", fecha: "¿Desde cuándo?", fechaTarjeta: "Desde el", campos: ["devolucion"] },
  { id: "perdidos", nombre: "Objetos perdidos y encontrados", icono: "package-search", color: "terracota", fecha: "¿Qué día se perdió o se encontró?", fechaTarjeta: "Ocurrió el", fechaPasada: true },
  { id: "donaciones", nombre: "Donaciones", icono: "gift", color: "oliva", fecha: "¿Hasta cuándo?", fechaTarjeta: "Hasta el", campos: ["condicion"] },
  { id: "mascotas", nombre: "Colaboración con mascotas", icono: "paw-print", color: "salvia", fecha: "¿Para cuándo?", fechaTarjeta: "Para el", campos: ["mascota"] },
  { id: "cotidianas", nombre: "Ayuda con tareas cotidianas", icono: "list-checks", color: "verde", fecha: "¿Para cuándo?", fechaTarjeta: "Para el" },
  { id: "consultas", nombre: "Consultas y recomendaciones", icono: "circle-question-mark", color: "arena" },
  { id: "otras", nombre: "Otras necesidades", icono: "shapes", color: "marron", fecha: "¿Para cuándo?", fechaTarjeta: "Para el" },
];

// Todos son opcionales. tipo: "texto", "fecha" u "opciones".
// solo: "necesita" u "ofrece", si no corresponde a los dos tipos.
const CAMPOS_AYUDA = {
  lugar: { etiqueta: "Lugar del mandado", ayuda: "Por ejemplo, un comercio de Cerrillos.", icono: "store", tipo: "texto" },
  devolucion: { etiqueta: "Fecha de devolución", icono: "repeat", tipo: "fecha" },
  condicion: { etiqueta: "Estado de lo que donás", icono: "check", tipo: "opciones", valores: ["Nuevo", "Usado, en buen estado", "Para reparar"], solo: "ofrece" },
  mascota: { etiqueta: "Mascota", icono: "paw-print", tipo: "opciones", valores: ["Perro", "Gato", "Otra"] },
};

const TIPOS_AYUDA = {
  necesita: { nombre: "Necesito ayuda", vecino: "necesita ayuda", vos: "necesitás ayuda", accion: "Ofrecer ayuda" },
  ofrece: { nombre: "Quiero colaborar", vecino: "ofrece colaboración", vos: "ofrecés colaboración", accion: "Solicitar colaboración" },
};

const ESTADOS_AYUDA = {
  disponible: { nombre: "Disponible", tono: "salvia" },
  pendiente: { nombre: "Pendiente de confirmación", tono: "arena" },
  coordinacion: { nombre: "En coordinación", tono: "oliva" },
  resuelto: { nombre: "Resuelto", tono: "verde" },
  cancelado: { nombre: "Cancelado", tono: "terracota" },
};

const ESTADOS_RESPUESTA = {
  pendiente: { nombre: "Pendiente", tono: "arena" },
  aceptada: { nombre: "Aceptada", tono: "oliva" },
  rechazada: { nombre: "No aceptada", tono: "terracota" },
  cancelada: { nombre: "Cancelada", tono: "terracota" },
};

// Una publicación sin plazo se muestra durante estos días.
const VIGENCIA_AYUDA = 30;
