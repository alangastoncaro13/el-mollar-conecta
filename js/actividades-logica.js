// Reglas de Actividades. Son funciones puras: no tocan la página ni guardan
// nada. La futura base de datos debe aplicar estas mismas reglas.

function categoriaActividad(id) {
  return CATEGORIAS_ACTIVIDADES.find((categoria) => categoria.id === id);
}

function esGrupo({ modalidad }) {
  return modalidad === "interes";
}

// Es comercial si se cobra o si la organiza un emprendimiento del directorio.
function esComercial({ arancel, organizador }) {
  return Boolean(arancel || organizador.emprendimiento);
}

// Fechas

function numeroDeDia(fecha) {
  return new Date(`${fecha}T12:00:00Z`).getUTCDay();
}

function diasEntre(desde, hasta) {
  return Math.round((new Date(`${hasta}T12:00:00Z`) - new Date(`${desde}T12:00:00Z`)) / 86400000);
}

// Ubicación en el mes: del primer al cuarto sábado, o el último (5).
function semanaDelMes(fecha) {
  return Math.ceil(Number(fecha.slice(8)) / 7);
}

function esUltimaSemana(fecha) {
  return sumarDias(fecha, 7).slice(0, 7) !== fecha.slice(0, 7);
}

function ultimaFechaPosible({ fecha, recurrencia }) {
  if (!recurrencia) return fecha;
  return recurrencia.fin || sumarDias(fecha, LIMITES_ACTIVIDADES.vigencia);
}

function ocurreEl(actividad, fecha) {
  const { fecha: inicio, recurrencia, suspendidas = [] } = actividad;
  if (!inicio || fecha < inicio || fecha > ultimaFechaPosible(actividad) || suspendidas.includes(fecha)) return false;
  if (!recurrencia) return true;
  const mismoDia = numeroDeDia(fecha) === numeroDeDia(inicio);
  switch (recurrencia.frecuencia) {
    case "diaria": return true;
    case "semanal": return mismoDia;
    case "quincenal": return mismoDia && diasEntre(inicio, fecha) % 14 === 0;
    case "mensual": return mismoDia && (semanaDelMes(inicio) === 5 ? esUltimaSemana(fecha) : semanaDelMes(fecha) === semanaDelMes(inicio));
    case "personalizada": return recurrencia.dias.includes(numeroDeDia(fecha));
    default: return fecha === inicio;
  }
}

// La próxima vez que se hace, incluida la que está en curso, o null.
function proximaFecha(actividad, ahora = ahoraEnSalta()) {
  if (!actividad.fecha) return null;
  const hoy = ahora.slice(0, 10);
  const ultima = ultimaFechaPosible(actividad);
  for (let fecha = actividad.fecha > hoy ? actividad.fecha : hoy; fecha <= ultima; fecha = sumarDias(fecha, 1)) {
    if (ocurreEl(actividad, fecha) && `${fecha}T${actividad.hasta}` > ahora) return fecha;
  }
  return null;
}

// Cupos

function solicitudesEn({ solicitudes }, estado) {
  return solicitudes.filter((solicitud) => solicitud.estado === estado);
}

function cantidadDePersonas(actividad) {
  return solicitudesEn(actividad, esGrupo(actividad) ? "interesada" : "aceptada")
    .reduce((total, { personas }) => total + personas, 0);
}

function lugaresDisponibles(actividad) {
  return actividad.cupo ? Math.max(0, actividad.cupo - cantidadDePersonas(actividad)) : Infinity;
}

// Va a la lista de espera si no entra o si ya hay otros esperando.
function vaAListaDeEspera(actividad, personas = 1) {
  return personas > lugaresDisponibles(actividad) || solicitudesEn(actividad, "espera").length > 0;
}

// Estados

function enCurso(actividad, ahora = ahoraEnSalta()) {
  const proxima = proximaFecha(actividad, ahora);
  return Boolean(proxima) && `${proxima}T${actividad.desde}` <= ahora;
}

// Devuelve una lista: una reprogramada también puede tener cupos completos.
function estadosDeActividad(actividad, ahora = ahoraEnSalta()) {
  if (esGrupo(actividad)) return [actividad.grupo];
  if (actividad.cierre) return [actividad.cierre];
  if (!proximaFecha(actividad, ahora)) return ["finalizada"];
  const estados = actividad.reprogramada ? ["reprogramada"] : [];
  if (enCurso(actividad, ahora)) return [...estados, "en-curso"];
  if (actividad.proximamente) return [...estados, "proximamente"];
  return [...estados, lugaresDisponibles(actividad) ? "abierta" : "completa"];
}

function estaArchivada(actividad) {
  return estadosDeActividad(actividad).some((estado) => ["finalizada", "cancelada", "inactivo"].includes(estado));
}

// Con el cupo completo también recibe: van a la lista de espera.
function recibeParticipantes(actividad) {
  if (estaArchivada(actividad) || actividad.proximamente) return false;
  return esGrupo(actividad) || Boolean(actividad.recurrencia) || !enCurso(actividad);
}

// Textos

const enPlural = (dia) => (dia.endsWith("s") ? dia : `${dia}s`);

function enumerar(palabras) {
  return palabras.length < 2 ? palabras.join("") : `${palabras.slice(0, -1).join(", ")} y ${palabras.at(-1)}`;
}

function recurrenciaLegible({ fecha, recurrencia }) {
  if (!recurrencia) return "";
  const { frecuencia, dias = [], fin } = recurrencia;
  const dia = fecha && DIAS[numeroDeDia(fecha)];
  const semana = fecha && ["primer", "segundo", "tercer", "cuarto", "último"][semanaDelMes(fecha) - 1];
  // La semana empieza el lunes.
  const elegidos = [...dias].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((numero) => enPlural(DIAS[numero]));
  const legible = frecuencia === "personalizada"
    ? `Los ${enumerar(elegidos)}`
    : (fecha && {
      semanal: `Todos los ${enPlural(dia || "")}`,
      quincenal: `${enPlural(dia || "")}, cada dos semanas`,
      mensual: `El ${semana} ${dia} de cada mes`,
    }[frecuencia]) || FRECUENCIAS[frecuencia].suelta;
  return `${legible.charAt(0).toUpperCase()}${legible.slice(1)}${fin ? `, hasta el ${fechaCorta(fin)}` : ""}`;
}

function costoLegible({ arancel }) {
  if (!arancel) return "Gratuita";
  return arancel.precio ? `$ ${arancel.precio.toLocaleString("es-AR")} ${UNIDADES_PRECIO[arancel.por]}` : "Arancelada, precio a confirmar";
}

// Listado y calendario

// Sin elegir un estado quedan afuera las archivadas. El orden es por fecha y
// después alfabético: ningún organizador tiene prioridad.
function filtrarActividades(actividades, {
  busqueda = "", categoria = "", modalidad = "", costo = "", organiza = "", dias = "", estado = "", emprendimiento = "",
} = {}) {
  const palabras = normalizar(busqueda).split(/\s+/).filter(Boolean);
  const limite = dias && sumarDias(ahoraEnSalta().slice(0, 10), Number(dias) - 1);

  const coincide = ({ titulo, descripcion, zona, organizador, categoria: id }) => {
    const contenido = normalizar([titulo, descripcion, zona, organizador.nombre, categoriaActividad(id).nombre].join(" "));
    return palabras.every((palabra) => contenido.includes(palabra));
  };

  return actividades
    .filter((actividad) => (estado ? estadosDeActividad(actividad).includes(estado) : !estaArchivada(actividad)))
    .filter(coincide)
    .filter((actividad) => !categoria || actividad.categoria === categoria)
    .filter((actividad) => !modalidad || actividad.modalidad === modalidad)
    .filter(({ arancel }) => !costo || (costo === "arancelada") === Boolean(arancel))
    .filter((actividad) => !organiza || (organiza === "comercial") === esComercial(actividad))
    .filter(({ organizador }) => !emprendimiento || organizador.emprendimiento === emprendimiento)
    .map((actividad) => ({ actividad, proxima: proximaFecha(actividad) || "" }))
    .filter(({ proxima }) => !limite || (proxima && proxima <= limite))
    .sort((a, b) => `${a.proxima || "9999"}${a.actividad.desde}`.localeCompare(`${b.proxima || "9999"}${b.actividad.desde}`)
      || a.actividad.titulo.localeCompare(b.actividad.titulo, "es"))
    .map(({ actividad }) => actividad);
}

// mes: "2026-01". Devuelve [{ fecha, actividades }] con todos sus días.
function diasDelMes(actividades, mes) {
  const hoy = ahoraEnSalta().slice(0, 10);
  const dias = [];
  for (let fecha = `${mes}-01`; fecha.startsWith(mes); fecha = sumarDias(fecha, 1)) {
    dias.push({
      fecha,
      actividades: actividades
        .filter((actividad) => ocurreEl(actividad, fecha) && (actividad.cierre !== "finalizada" || fecha <= hoy))
        .sort((a, b) => a.desde.localeCompare(b.desde)),
    });
  }
  return dias;
}

function sumarMeses(mes, cantidad) {
  const [anio, numero] = mes.split("-").map(Number);
  return new Date(Date.UTC(anio, numero - 1 + cantidad, 1)).toISOString().slice(0, 7);
}

// Primer control de contenido. Son señales simples: no reemplazan los reportes
// ni la revisión de una persona. Se busca sobre el texto sin acentos.
const ACTIVIDADES_NO_PERMITIDAS = /\b(apuestas?|casino|por plata|drogas?|armas? de fuego|picadas? de (autos?|motos?)|carreras? clandestinas?|rinas?|pelea de (gallos|perros))\b/;

function actividadNoPermitida(valor) {
  return ACTIVIDADES_NO_PERMITIDAS.test(normalizar(valor))
    ? "Parece una actividad ilegal o peligrosa, que no está permitida. Si no lo es, describila con otras palabras."
    : "";
}
