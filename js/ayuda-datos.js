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

// Publicaciones inventadas: la página las muestra siempre como "Ejemplo".
// "haceDias" y "enDias" se convierten en fechas contadas desde hoy, para que
// no venzan. Las publicaciones reales tienen "publicada" y "fecha".
const EJEMPLOS_AYUDA = [
  {
    id: "ejemplo-1", tipo: "necesita", categoria: "mandados", nombre: "Marta", haceDias: 0, enDias: 1,
    titulo: "Traer pan y leche de Cerrillos",
    descripcion: "Esta semana no puedo salir. Si alguien va al centro, me ayudaría mucho.",
    zona: "Cerca de la entrada del barrio", detalles: { lugar: "Panadería y almacén, Cerrillos" }, observaciones: "", respuestas: [],
  },
  {
    id: "ejemplo-2", tipo: "ofrece", categoria: "herramientas", nombre: "Hugo", haceDias: 1,
    titulo: "Presto una escalera de aluminio",
    descripcion: "Es de seis escalones. La uso poco y puede servirle a otro vecino.",
    zona: "Cerca de la plaza", detalles: {}, observaciones: "Conviene retirarla entre dos personas.", respuestas: [],
  },
  {
    id: "ejemplo-3", tipo: "necesita", categoria: "perdidos", nombre: "Sofía", haceDias: 1, enDias: -2,
    titulo: "Perdí un llavero azul",
    descripcion: "Tiene tres llaves y una cinta tejida. Creo que se me cayó caminando.",
    zona: "Camino principal", detalles: {}, observaciones: "",
    respuestas: [{ id: "ejemplo-3-a", nombre: "Pablo", estado: "pendiente" }],
  },
  {
    id: "ejemplo-4", tipo: "ofrece", categoria: "donaciones", nombre: "Inés", haceDias: 3, enDias: 7,
    titulo: "Dono libros infantiles",
    descripcion: "Son doce cuentos para chicos de cuatro a ocho años.",
    zona: "Zona norte del barrio", detalles: { condicion: "Usado, en buen estado" }, observaciones: "",
    respuestas: [{ id: "ejemplo-4-a", nombre: "Carla", estado: "aceptada" }],
  },
  {
    id: "ejemplo-5", tipo: "necesita", categoria: "mascotas", nombre: "Tomás", haceDias: 2, enDias: 5,
    titulo: "Darle de comer a mi gato",
    descripcion: "Viajo un fin de semana y busco a alguien que pase una vez por día.",
    zona: "Zona sur del barrio", detalles: { mascota: "Gato" }, observaciones: "", respuestas: [],
  },
  {
    id: "ejemplo-6", tipo: "ofrece", categoria: "cotidianas", nombre: "Clara", haceDias: 4,
    titulo: "Ayudo a usar el celular",
    descripcion: "Puedo explicar cómo hacer videollamadas, sacar turnos o guardar fotos.",
    zona: "Cerca de la plaza", detalles: {}, observaciones: "Tengo tiempo los sábados a la mañana.", respuestas: [],
  },
  {
    id: "ejemplo-7", tipo: "necesita", categoria: "consultas", nombre: "Raúl", haceDias: 6, cierre: "resuelto",
    titulo: "¿Qué árbol da buena sombra?",
    descripcion: "Busco uno que crezca rápido y necesite poca agua.",
    zona: "El Mollar", detalles: {}, observaciones: "",
    respuestas: [{ id: "ejemplo-7-a", nombre: "Elena", estado: "aceptada" }],
  },
  {
    id: "ejemplo-8", tipo: "ofrece", categoria: "otras", nombre: "Nora", haceDias: 8, cierre: "cancelado",
    titulo: "Lugar para guardar una bicicleta",
    descripcion: "Tengo espacio bajo techo por unas semanas.",
    zona: "Zona norte del barrio", detalles: {}, observaciones: "", respuestas: [],
  },
];
