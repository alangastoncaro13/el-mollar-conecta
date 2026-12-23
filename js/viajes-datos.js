// Datos de Viajes compartidos. Acá no hay nada de diseño ni de lógica.
//
// Todavía no hay base de datos: las publicaciones de EJEMPLOS_VIAJES son
// inventadas y la página las muestra siempre como "Ejemplo".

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

// "enDias" se convierte en una fecha contada desde hoy, para que los ejemplos
// no venzan. Las publicaciones reales tienen "fecha" (AAAA-MM-DD).
const EJEMPLOS_VIAJES = [
  {
    id: "ejemplo-1", tipo: "ofrece", nombre: "Lucía", origen: "El Mollar", destino: "Salta capital",
    enDias: 1, hora: "07:30", lugares: 3, idaVuelta: true, horaRegreso: "13:30", equipaje: "mano",
    dias: [1, 2, 3, 4, 5], observaciones: "Salgo puntual.",
    solicitudes: [{ id: "ejemplo-1-a", nombre: "Marta", lugares: 1, estado: "aceptada" }],
  },
  {
    id: "ejemplo-2", tipo: "ofrece", nombre: "Diego", origen: "El Mollar", destino: "Cerrillos",
    enDias: 1, hora: "10:00", lugares: 2, idaVuelta: false, equipaje: "valija", dias: [],
    aceptaMandados: true,
    observaciones: "", solicitudes: [],
  },
  {
    id: "ejemplo-3", tipo: "ofrece", nombre: "Ana", origen: "Salta capital", destino: "El Mollar",
    enDias: 2, hora: "18:15", lugares: 1, idaVuelta: false, equipaje: "no", dias: [],
    observaciones: "",
    solicitudes: [{ id: "ejemplo-3-a", nombre: "Pablo", lugares: 1, estado: "aceptada" }],
  },
  {
    id: "ejemplo-4", tipo: "necesita", nombre: "Rosa", origen: "El Mollar", destino: "Salta capital",
    enDias: 2, hora: "09:00", flexibilidad: "hora", pasajeros: 1, idaVuelta: true,
    observaciones: "Tengo un turno a las 10:30.", solicitudes: [],
  },
  {
    id: "ejemplo-5", tipo: "necesita", nombre: "Julián", origen: "El Mollar", destino: "Rosario de Lerma",
    enDias: 4, hora: "16:00", flexibilidad: "media", pasajeros: 2, idaVuelta: false,
    observaciones: "",
    solicitudes: [{ id: "ejemplo-5-a", nombre: "Carla", lugares: 2, estado: "pendiente" }],
  },
];
