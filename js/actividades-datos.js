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

// Actividades de muestra: la página las presenta siempre como "Ejemplo".
// La fecha se cuenta desde hoy: "enDias" y, con "diaSemana", el primer día de la
// semana que caiga desde ahí. Las actividades reales tienen "fecha".
const foto = (id, pagina, autor) => ({ src: `https://images.unsplash.com/photo-${id}`, pagina: `https://unsplash.com/photos/${pagina}`, autor });
const confirmadas = (...personas) => personas.map(([nombre, cantidad = 1]) => ({ nombre, personas: cantidad, estado: "aceptada" }));

const EJEMPLOS_ACTIVIDADES = [
  {
    id: "ejemplo-caminata", modalidad: "encuentro", categoria: "naturaleza",
    titulo: "Caminata de los sábados",
    descripcion: "Salimos temprano y caminamos dos horas a ritmo tranquilo, con una parada para tomar mate.",
    enDias: 1, diaSemana: 6, desde: "08:00", hasta: "10:00", recurrencia: { frecuencia: "semanal" },
    zona: "Cerca de la entrada del barrio", publico: "todos",
    requisitos: "Poder caminar unos 5 kilómetros.", materiales: "Agua, gorra y calzado cómodo.",
    organizador: { nombre: "Marta" }, solicitudes: confirmadas(["Hugo", 2], ["Elena"], ["Diego", 3]),
    imagen: foto("1612735579580-a0dcddd2cf15", "BYg9nQPNotw", "Adam Hornyak"),
  },
  {
    id: "ejemplo-barriletes", modalidad: "encuentro", categoria: "familia",
    titulo: "Tarde de barriletes",
    descripcion: "Armamos barriletes con papel y cañas y después los remontamos. Si llueve, la pasamos para otro día.",
    enDias: 3, desde: "17:00", hasta: "19:00", cupo: 20, zona: "Espacio verde del barrio", publico: "infantil",
    materiales: "Papel barrilete, hilo y pegamento.",
    organizador: { nombre: "Lucía" }, solicitudes: confirmadas(["Pablo", 3], ["Inés", 4]),
    imagen: foto("1776477582323-0c0238c83e9d", "3yqVCoT9Ico", "Anais Lauret"),
  },
  {
    id: "ejemplo-arboles", modalidad: "encuentro", categoria: "voluntariado",
    titulo: "Plantamos árboles nativos",
    descripcion: "Una mañana para sumar sombra al barrio. No hace falta saber de plantas.",
    enDias: 6, desde: "09:00", hasta: "12:00", zona: "Zona norte del barrio", publico: "todos",
    materiales: "Guantes y, si tenés, una pala.",
    organizador: { nombre: "Hugo" }, solicitudes: confirmadas(["Carla", 2], ["Martín"], ["Rosa"]),
    imagen: foto("1710361006404-a13d01802ce9", "kGmz87qVQBM", "Phil Desforges"),
  },
  {
    id: "ejemplo-guitarreada", modalidad: "encuentro", categoria: "ferias",
    titulo: "Guitarreada de viernes",
    descripcion: "Una noche para tocar, cantar y conocernos. Cada uno lleva algo para compartir.",
    enDias: 10, diaSemana: 5, desde: "20:30", hasta: "23:30", zona: "Cerca de la plaza", publico: "todos",
    materiales: "Tu instrumento, si tocás, y una reposera.", reprogramada: true,
    novedades: ["La pasamos una semana por pronóstico de lluvia."],
    organizador: { nombre: "Julián" }, solicitudes: confirmadas(["Ana", 2], ["Tomás"], ["Carla", 2]),
    imagen: foto("1533086723868-6060511e4168", "BdfHZ4LH11A", "Kevin Erdvig"),
  },
  {
    id: "ejemplo-ceramica", modalidad: "organizada", categoria: "arte",
    titulo: "Taller de cerámica para empezar",
    descripcion: "Modelamos una pieza a mano, desde cero. Una semana después la retirás horneada.",
    enDias: 15, desde: "16:00", hasta: "19:00", cupo: 6, zona: "Zona sur del barrio", publico: "adultos",
    arancel: { precio: 15000, por: "persona" }, materiales: "Están incluidos. Traé un delantal.",
    organizador: { nombre: "Inés" }, solicitudes: confirmadas(["Lucía"], ["Elena", 2], ["Marta"]),
    imagen: foto("1589051088132-06f36a22012a", "G4IB-r6nsJI", "Anne Nygård"),
  },
  {
    id: "ejemplo-hidroponia", modalidad: "organizada", categoria: "talleres",
    titulo: "Introducción a la hidroponía",
    descripcion: "Cómo cultivar verduras de hoja sin tierra, con un sistema chico para el patio o el balcón.",
    enDias: 24, diaSemana: 6, desde: "10:00", hasta: "13:00", cupo: 8, zona: "El Mollar, lugar a confirmar", publico: "adultos",
    arancel: { precio: null, por: "persona" }, proximamente: true, requisitos: "No hace falta experiencia.",
    organizador: { nombre: "Soluciones Tecnológicas", emprendimiento: "soluciones-tecnologicas" }, solicitudes: [],
    imagen: foto("1682629088818-1ec55d0cf45b", "Q1Q0vEgiIbI", "Nadine Primeau"),
  },
  {
    id: "ejemplo-yoga", modalidad: "organizada", categoria: "bienestar",
    titulo: "Yoga al aire libre",
    descripcion: "Clases suaves, para todos los niveles. La inscripción es para el grupo completo de clases.",
    enDias: 1, desde: "19:00", hasta: "20:00", recurrencia: { frecuencia: "personalizada", dias: [1, 3] },
    cupo: 12, zona: "Espacio verde del barrio", publico: "adultos", arancel: { precio: 8000, por: "clase" },
    requisitos: "Si tenés una lesión, consultá antes con tu médico.", materiales: "Una colchoneta y agua.",
    organizador: { nombre: "Carolina, instructora" }, solicitudes: confirmadas(["Rosa"], ["Ana"], ["Marta", 2], ["Pablo"]),
    imagen: foto("1758797315487-b3b225dff7d8", "dQm-kS_l1dg", "Abhayaranya Yoga Ashram"),
  },
  {
    id: "ejemplo-futbol", modalidad: "encuentro", categoria: "deportes",
    titulo: "Fútbol mixto de los jueves",
    descripcion: "Partido amistoso. Armamos los equipos en el momento.",
    enDias: 1, diaSemana: 4, desde: "20:00", hasta: "21:30", recurrencia: { frecuencia: "semanal" },
    cupo: 14, zona: "Cancha a confirmar", publico: "adultos", materiales: "Botines o zapatillas.",
    organizador: { nombre: "Martín" }, solicitudes: confirmadas(["Diego", 4], ["Julián", 3], ["Pablo", 2], ["Tomás", 3]),
    imagen: foto("1575361204480-aadea25e6e68", "dKCKiC0BQtU", "Wesley Tingey"),
  },
  {
    id: "ejemplo-huerta", modalidad: "encuentro", categoria: "talleres",
    titulo: "Taller de huerta y jardinería",
    descripcion: "Cada encuentro tiene un tema: suelo, siembra, riego y compost. Intercambiamos semillas y plantines.",
    enDias: 4, diaSemana: 6, desde: "17:30", hasta: "19:00", recurrencia: { frecuencia: "quincenal" },
    cupo: 10, zona: "Zona norte del barrio", publico: "todos", materiales: "Guantes y una maceta.",
    organizador: { nombre: "Elena" },
    solicitudes: [...confirmadas(["Rosa", 2], ["Hugo", 3], ["Carla", 2], ["Lucía", 3]), { nombre: "Diego", personas: 1, estado: "espera" }],
    imagen: foto("1622383563227-04401ab4e5ea", "CbZh3kaPxrE", "Jonathan Kemper"),
  },
  {
    id: "ejemplo-feria", modalidad: "encuentro", categoria: "ferias",
    titulo: "Feria del barrio",
    descripcion: "Artesanías, plantas, comidas caseras y usados. Pasá a conocer lo que hacen tus vecinos.",
    enDias: 9, diaSemana: 0, desde: "10:00", hasta: "14:00", recurrencia: { frecuencia: "mensual" },
    zona: "Cerca de la plaza", publico: "todos", requisitos: "Para tener un puesto, avisá antes.",
    organizador: { nombre: "Rosa" }, solicitudes: confirmadas(["Inés", 2], ["Marta"], ["Ana", 4]),
    imagen: foto("1776409933815-3497439f829a", "0q2ffrZ6FKU", "Omar"),
  },
  {
    id: "ejemplo-lectura", modalidad: "interes", categoria: "arte",
    titulo: "Club de lectura",
    descripcion: "La idea es elegir un libro entre todos y juntarnos a conversarlo. Los días los definimos cuando seamos suficientes.",
    recurrencia: { frecuencia: "mensual" }, zona: "A definir, dentro del barrio", publico: "adultos",
    organizador: { nombre: "Ana" }, grupo: "buscando",
    solicitudes: ["Carla", "Pablo", "Elena", "Inés"].map((nombre) => ({ nombre, personas: 1, estado: "interesada" })),
    imagen: foto("1474366521946-c3d4b507abf2", "OfaDD5o8hpk", "freestocks"),
  },
  {
    id: "ejemplo-running", modalidad: "interes", categoria: "deportes",
    titulo: "Grupo de running",
    descripcion: "Corremos entre 4 y 6 kilómetros, cada uno a su ritmo. Nadie queda atrás.",
    enDias: 1, desde: "07:00", hasta: "08:00", recurrencia: { frecuencia: "personalizada", dias: [2, 5] },
    zona: "Cerca de la entrada del barrio", publico: "adultos",
    requisitos: "Si hace mucho que no hacés ejercicio, consultá antes con tu médico.", materiales: "Agua y ropa visible.",
    organizador: { nombre: "Diego" }, grupo: "activo",
    solicitudes: ["Lucía", "Tomás", "Martín", "Julia", "Hugo", "Rosa", "Ana"].map((nombre) => ({ nombre, personas: 1, estado: "interesada" })),
    imagen: foto("1788236330642-4e52b2a27cec", "88radmUkRKA", "Ben Hadfield"),
  },
  // Dos propias, para que "Mis actividades" muestre cómo se organizan.
  {
    id: "ejemplo-empanadas", modalidad: "encuentro", categoria: "gastronomia", propia: true,
    titulo: "Cocinamos empanadas entre vecinos",
    descripcion: "Hacemos masa y relleno desde cero, y después comemos juntos. Entre todos llevamos los ingredientes.",
    enDias: 8, desde: "18:00", hasta: "21:00", cupo: 8, zona: "Cerca de la plaza", publico: "adultos",
    materiales: "Un delantal y algún ingrediente para compartir.",
    organizador: { nombre: "Vos" },
    solicitudes: [
      ...confirmadas(["Marta", 3], ["Hugo", 2]),
      { nombre: "Julia", personas: 2, estado: "pendiente" },
      { nombre: "Tomás", personas: 2, estado: "pendiente" },
    ],
    imagen: foto("1769254870299-338bfd99aabd", "7ntwSjz8HZE", "Ana Beatriz"),
  },
  {
    id: "ejemplo-cine", modalidad: "encuentro", categoria: "arte", propia: true,
    titulo: "Cine bajo las estrellas",
    descripcion: "Vimos una película al aire libre, con pochoclos y mantas.",
    enDias: -10, desde: "20:30", hasta: "22:30", zona: "Espacio verde del barrio", publico: "todos",
    organizador: { nombre: "Vos" }, solicitudes: confirmadas(["Lucía", 4], ["Ana", 2], ["Pablo", 3]),
  },
];
