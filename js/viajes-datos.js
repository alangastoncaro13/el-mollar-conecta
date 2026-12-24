// Datos de Viajes compartidos. Acá no hay nada de diseño ni de lógica.

const LOCALIDADES = [
  "El Mollar",
  "Cerrillos",
  "Salta capital",
  "La Merced",
  "El Carril",
  "Rosario de Lerma",
  "Campo Quijano",
];

// Orden según getDay(): 0 es domingo.
const DIAS_SEMANA = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

const ESTADOS_VIAJE = {
  disponible: { nombre: "Disponible", tono: "salvia" },
  pendiente: { nombre: "Solicitud pendiente", tono: "arena" },
  confirmado: { nombre: "Confirmado", tono: "oliva" },
  completo: { nombre: "Completo", tono: "marron" },
  cancelado: { nombre: "Cancelado", tono: "terracota" },
  finalizado: { nombre: "Finalizado", tono: "verde" },
};

const ESTADOS_SOLICITUD = {
  pendiente: { nombre: "Pendiente", tono: "arena" },
  aceptada: { nombre: "Aceptada", tono: "oliva" },
  rechazada: { nombre: "Rechazada", tono: "terracota" },
  cancelada: { nombre: "Cancelada", tono: "terracota" },
};

const EQUIPAJE = {
  no: "Sin equipaje",
  mano: "Equipaje de mano",
  valija: "Lugar para valijas",
};

const FLEXIBILIDAD = {
  exacto: "Horario fijo",
  media: "Hasta 30 minutos de diferencia",
  hora: "Hasta 1 hora de diferencia",
  libre: "Cualquier horario del día",
};

// Una publicación recurrente se muestra durante estos días desde su inicio.
const VIGENCIA_RECURRENTE = 30;
