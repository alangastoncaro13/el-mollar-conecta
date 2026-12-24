// Datos de Clasificados. Acá no hay nada de diseño ni de lógica.
//
// Para sumar una categoría, copiá un bloque de CATEGORIAS_CLASIFICADOS y cambiá
// sus datos: aparece sola en los accesos rápidos, el filtro y el formulario.
//
// icono:     un nombre que exista en js/icons.js
// color:     oliva, verde, salvia, arena, terracota o marron (css/variables.css)
// campos:    opcional. Características propias, definidas en CAMPOS_CLASIFICADO.
// esInmueble: true si no corresponde pedir estado, entrega ni traslado.
//
// Los servicios profesionales y las ventas habituales van en el directorio
// (js/emprendimientos.js), con categorías propias.

const CATEGORIAS_CLASIFICADOS = [
  { id: "hogar", nombre: "Hogar y muebles", icono: "sofa", color: "arena", campos: ["medidas", "material"] },
  { id: "jardin", nombre: "Jardín y plantas", icono: "flower", color: "salvia", campos: ["medidas"] },
  { id: "herramientas", nombre: "Herramientas", icono: "wrench", color: "marron", campos: ["marca"] },
  { id: "tecnologia", nombre: "Tecnología y electrónica", icono: "cpu", color: "verde", campos: ["marca"] },
  { id: "electrodomesticos", nombre: "Electrodomésticos", icono: "washing-machine", color: "arena", campos: ["marca", "medidas"] },
  { id: "construccion", nombre: "Construcción y materiales", icono: "blocks", color: "terracota", campos: ["cantidad", "medidas"] },
  { id: "indumentaria", nombre: "Indumentaria", icono: "shirt", color: "salvia", campos: ["talle"] },
  { id: "deportes", nombre: "Deportes y recreación", icono: "bike", color: "oliva", campos: ["marca", "medidas"] },
  { id: "vehiculos", nombre: "Vehículos y accesorios", icono: "car-front", color: "marron", campos: ["marca", "anio"] },
  { id: "inmuebles", nombre: "Inmuebles", icono: "building", color: "verde", campos: ["operacion", "superficie"], esInmueble: true },
  { id: "otros", nombre: "Otros", icono: "shapes", color: "terracota" },
];

// Todos son opcionales. Con "valores" se elige de una lista; sin ella, se escribe.
const CAMPOS_CLASIFICADO = {
  medidas: { etiqueta: "Medidas", ayuda: "Por ejemplo, 120 x 80 cm." },
  material: { etiqueta: "Material" },
  marca: { etiqueta: "Marca y modelo" },
  cantidad: { etiqueta: "Cantidad" },
  talle: { etiqueta: "Talle" },
  anio: { etiqueta: "Año" },
  operacion: { etiqueta: "Operación", valores: ["Venta", "Alquiler", "Alquiler temporario"] },
  superficie: { etiqueta: "Superficie", ayuda: "Por ejemplo, 300 m²." },
};

// precio: "obligatorio", "opcional" o "no". cierre: estado al terminar.
// vecino y vos: cómo se nombra a quien publicó.
const TIPOS_CLASIFICADO = {
  vendo: { nombre: "Vendo", tono: "oliva", precio: "obligatorio", vecino: "Vende", vos: "Vendés vos", cierre: "vendido", cerrar: "Marcar como vendido" },
  busco: { nombre: "Busco", tono: "marron", precio: "opcional", vecino: "Busca", vos: "Buscás vos", cierre: "resuelto", cerrar: "Marcar como resuelto" },
  intercambio: { nombre: "Intercambio", tono: "terracota", precio: "no", vecino: "Intercambia", vos: "Intercambiás vos", cierre: "resuelto", cerrar: "Marcar como resuelto" },
  regalo: { nombre: "Regalo", tono: "salvia", precio: "no", vecino: "Regala", vos: "Regalás vos", cierre: "resuelto", cerrar: "Marcar como resuelto" },
};

const CONDICIONES_PRODUCTO = {
  nuevo: "Nuevo",
  "como-nuevo": "Como nuevo",
  "buen-estado": "Usado, en buen estado",
  detalles: "Usado, con detalles",
  reparar: "Para reparar",
  "no-corresponde": "No corresponde",
};

const MONEDAS = {
  ARS: { simbolo: "$", nombre: "Pesos (ARS)", enTexto: "pesos (ARS)" },
  USD: { simbolo: "US$", nombre: "Dólares (USD)", enTexto: "dólares (USD)" },
};

const ENTREGAS = {
  retiro: "Se retira en la zona",
  barrio: "Entrega dentro del barrio",
  encuentro: "Punto de encuentro a acordar",
};

// "vencido" no se guarda: se calcula con la fecha (js/clasificados-logica.js).
const ESTADOS_CLASIFICADO = {
  activo: { nombre: "Activo", tono: "salvia" },
  reservado: { nombre: "Reservado", tono: "arena" },
  vendido: { nombre: "Vendido", tono: "verde" },
  resuelto: { nombre: "Resuelto", tono: "verde" },
  pausado: { nombre: "Pausado", tono: "terracota" },
  vencido: { nombre: "Vencido", tono: "marron" },
};

const PERIODOS_CLASIFICADOS = { 1: "Hoy", 7: "Últimos 7 días", 15: "Últimos 15 días" };

const LIMITES_CLASIFICADOS = {
  fotos: 5,
  vigencia: 30, // días que se muestra una publicación sin renovar
  activas: 10, // publicaciones activas por persona; más que eso es actividad comercial
};
