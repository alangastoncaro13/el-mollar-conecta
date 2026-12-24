// Datos de Actividades y experiencias. Acá no hay nada de diseño ni de lógica.
//
// Para sumar una categoría, copiá un bloque de CATEGORIAS_ACTIVIDADES y cambiá
// sus datos: aparece sola en los accesos rápidos y en el formulario.
//
// icono: un nombre que exista en js/icons.js
// color: oliva, verde, salvia, arena, terracota o marron (css/variables.css)

const CATEGORIAS_ACTIVIDADES = [
  { id: "deportes", nombre: "Deportes", icono: "dumbbell", color: "oliva" },
  { id: "bienestar", nombre: "Salud y bienestar", icono: "heart-pulse", color: "terracota" },
  { id: "naturaleza", nombre: "Naturaleza y aire libre", icono: "trees", color: "verde" },
  { id: "gastronomia", nombre: "Gastronomía", icono: "utensils", color: "arena" },
  { id: "talleres", nombre: "Talleres y capacitaciones", icono: "graduation-cap", color: "salvia" },
  { id: "arte", nombre: "Arte y cultura", icono: "palette", color: "marron" },
  { id: "familia", nombre: "Actividades infantiles y familiares", icono: "baby", color: "terracota" },
  { id: "ferias", nombre: "Ferias y encuentros sociales", icono: "users", color: "arena" },
  { id: "voluntariado", nombre: "Voluntariado", icono: "hand-heart", color: "verde" },
  { id: "otras", nombre: "Otras actividades", icono: "shapes", color: "salvia" },
];

const MODALIDADES = {
  encuentro: { nombre: "Encuentro comunitario", detalle: "Gratis, organizado entre vecinos." },
  organizada: { nombre: "Actividad organizada", detalle: "Con fecha, horario y organizador. Gratuita o arancelada." },
  interes: { nombre: "Grupo de interés", detalle: "Para encontrar vecinos con quienes hacer algo seguido. No hace falta una fecha." },
};

// suelta: cómo se lee cuando todavía no hay un día elegido.
const FRECUENCIAS = {
  diaria: { nombre: "Todos los días", suelta: "Todos los días" },
  semanal: { nombre: "Una vez por semana", suelta: "Una vez por semana" },
  quincenal: { nombre: "Cada dos semanas", suelta: "Cada dos semanas" },
  mensual: { nombre: "Una vez por mes", suelta: "Una vez por mes" },
  personalizada: { nombre: "En días que elijo", suelta: "" },
  "a-definir": { nombre: "A definir entre todos", suelta: "Frecuencia a definir", soloGrupos: true },
};

// Orden según getUTCDay(): 0 es domingo.
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

const PUBLICOS = {
  adultos: "Personas adultas",
  todos: "Todas las edades",
  infantil: "Chicos, con un adulto responsable",
};

const UNIDADES_PRECIO = { persona: "por persona", clase: "por clase", mes: "por mes" };

// No se guardan, salvo la cancelación y el cierre: se calculan en
// js/actividades-logica.js.
const ESTADOS_ACTIVIDAD = {
  proximamente: { nombre: "Próximamente", tono: "arena" },
  abierta: { nombre: "Inscripciones abiertas", tono: "salvia" },
  completa: { nombre: "Cupos completos", tono: "marron" },
  "en-curso": { nombre: "En curso", tono: "oliva" },
  finalizada: { nombre: "Finalizada", tono: "verde" },
  cancelada: { nombre: "Cancelada", tono: "terracota" },
  reprogramada: { nombre: "Reprogramada", tono: "terracota" },
};

// Los elige quien organiza el grupo.
const ESTADOS_GRUPO = {
  buscando: { nombre: "Buscando participantes", tono: "arena" },
  formado: { nombre: "Grupo formado", tono: "salvia" },
  activo: { nombre: "Activo", tono: "oliva" },
  inactivo: { nombre: "Inactivo", tono: "marron" },
};

const ESTADOS_PARTICIPACION = {
  pendiente: { nombre: "Pendiente", tono: "arena" },
  aceptada: { nombre: "Confirmada", tono: "oliva" },
  espera: { nombre: "Lista de espera", tono: "marron" },
  rechazada: { nombre: "No aceptada", tono: "terracota" },
  cancelada: { nombre: "Cancelada", tono: "terracota" },
  interesada: { nombre: "Le interesa", tono: "salvia" },
};

const LIMITES_ACTIVIDADES = {
  personas: 6, // lugares por solicitud
  vigencia: 180, // días que se repite una actividad recurrente sin fecha de fin
  mesesCalendario: 6,
};
