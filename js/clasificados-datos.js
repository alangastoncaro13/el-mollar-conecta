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

// Publicaciones y fotos de muestra: la página las presenta siempre como
// "Ejemplo". "haceDias" se convierte en una fecha contada desde hoy, para que no
// venzan solas. Las publicaciones reales tienen "publicada".
const unsplash = (foto, pagina, autor) => ({ src: `https://images.unsplash.com/photo-${foto}`, pagina: `https://unsplash.com/photos/${pagina}`, autor });

const EJEMPLOS_CLASIFICADOS = [
  {
    id: "ejemplo-mesa", tipo: "vendo", categoria: "hogar", nombre: "Lucía", haceDias: 0,
    titulo: "Mesa redonda de madera",
    descripcion: "Mesa para cuatro personas. Tiene alguna marca de uso en la tapa, casi no se nota. Las sillas no están incluidas.",
    condicion: "buen-estado", precio: 180000, moneda: "ARS", negociable: true,
    zona: "Cerca de la plaza", entregas: ["retiro"], detalles: { medidas: "110 cm de diámetro", material: "Madera" },
    fotos: [unsplash("1605239435870-67df4c54a0b3", "fkugMBhVf1c", "Mark Farías")],
  },
  {
    id: "ejemplo-suculentas", tipo: "regalo", categoria: "jardin", nombre: "Elena", haceDias: 0,
    titulo: "Suculentas para trasplantar",
    descripcion: "Se me multiplicaron y ya no tengo lugar. Regalo varias, con su maceta chica. Necesitan sol y poco riego.",
    condicion: "no-corresponde", zona: "Zona norte del barrio", entregas: ["retiro", "encuentro"], detalles: {}, enAyuda: true,
    fotos: [
      unsplash("1551893665-f843f600794e", "OSRpN1D52EM", "Angèle Kamp"),
      unsplash("1623804322653-ef9afccae982", "IMLnjVPyn8M", "Itzel Reyes"),
    ],
  },
  {
    id: "ejemplo-bicicleta", tipo: "vendo", categoria: "deportes", nombre: "Martín", haceDias: 1,
    titulo: "Bicicleta de paseo con canasto",
    descripcion: "Rodado 26, con cubiertas nuevas. Anda muy bien para moverse por el barrio.",
    condicion: "buen-estado", precio: 145000, moneda: "ARS", negociable: false,
    zona: "Cerca de la entrada del barrio", entregas: ["retiro", "barrio"], detalles: { medidas: "Rodado 26" },
    fotos: [unsplash("1523740856324-f2ce89135981", "Lpqg7ypu2B4", "Chris Barbalis")],
  },
  {
    id: "ejemplo-taladro", tipo: "intercambio", categoria: "herramientas", nombre: "Hugo", haceDias: 2,
    titulo: "Taladro inalámbrico",
    descripcion: "Funciona bien y la batería dura una tarde de trabajo. Lo cambio porque me quedaron dos.",
    aCambio: "Una lijadora o herramientas de jardín",
    condicion: "buen-estado", zona: "Zona sur del barrio", entregas: ["encuentro"], detalles: {},
    fotos: [unsplash("1504148455328-c376907d081c", "CuDoRFyTkAQ", "Quilia")],
  },
  {
    id: "ejemplo-ladrillos", tipo: "vendo", categoria: "construccion", nombre: "Raúl", haceDias: 3,
    titulo: "Ladrillos que sobraron de obra",
    descripcion: "Quedaron de una ampliación. Hay huecos y macizos. Se venden todos juntos.",
    condicion: "nuevo", precio: 95000, moneda: "ARS", negociable: true,
    zona: "Camino principal", entregas: ["retiro"], detalles: { cantidad: "Unas 200 unidades" },
    fotos: [
      unsplash("1559322575-2f4e66131d55", "TYiD9PaAHos", "Matt W Newman"),
      unsplash("1629608564457-5d74829a9e14", "O-rCs_m4dvM", "Lluvia Morales"),
    ],
  },
  {
    id: "ejemplo-notebook", tipo: "vendo", categoria: "tecnologia", nombre: "Carla", haceDias: 4, estado: "reservado",
    titulo: "Notebook para estudiar",
    descripcion: "La usé dos años para la facultad. Incluye el cargador original.",
    condicion: "como-nuevo", precio: 320, moneda: "USD", negociable: false,
    zona: "Cerca de la plaza", entregas: ["encuentro"], detalles: {},
    fotos: [unsplash("1663524789622-e23bb37ee7c7", "MqVtGOhaw1E", "Kelly Sikkema")],
  },
  {
    id: "ejemplo-escritorio", tipo: "busco", categoria: "hogar", nombre: "Pablo", haceDias: 5,
    titulo: "Escritorio chico",
    descripcion: "Busco uno para la habitación de mi hija. Puede tener detalles, lo restauro.",
    precio: 60000, moneda: "ARS", zona: "Zona norte del barrio", entregas: [], detalles: { medidas: "Hasta 100 cm de ancho" },
    fotos: [],
  },
  {
    id: "ejemplo-sillon", tipo: "vendo", categoria: "hogar", nombre: "Inés", haceDias: 8,
    titulo: "Sillón individual tapizado",
    descripcion: "Cómodo y firme, con apoyabrazos de madera. El tapizado es nuevo.",
    condicion: "como-nuevo", precio: 150, moneda: "USD", negociable: true,
    zona: "Zona sur del barrio", entregas: ["retiro"], detalles: { material: "Madera y tela" },
    fotos: [unsplash("1506332088442-9e0024864f5d", "WcEowyGAItU", "Lukas Juhas")],
  },
  // Dos propias, para que "Mis clasificados" muestre estados distintos.
  {
    id: "ejemplo-campera", tipo: "vendo", categoria: "indumentaria", nombre: "Vos", propia: true, haceDias: 6, estado: "pausado",
    titulo: "Campera de jean con abrigo",
    descripcion: "Tiene corderito por dentro. Muy poco uso.",
    condicion: "como-nuevo", precio: 48000, moneda: "ARS", negociable: false,
    zona: "El Mollar", entregas: ["encuentro"], detalles: { talle: "M" },
    fotos: [unsplash("1543076447-215ad9ba6923", "_BDBEP0ePQc", "Kemal Alkan")],
  },
  {
    id: "ejemplo-horno", tipo: "vendo", categoria: "electrodomesticos", nombre: "Vos", propia: true, haceDias: 40,
    titulo: "Horno eléctrico de mesada",
    descripcion: "Calienta parejo. Lo vendo porque compré uno más grande.",
    condicion: "detalles", precio: 70000, moneda: "ARS", negociable: true,
    zona: "El Mollar", entregas: ["retiro"], detalles: {},
    fotos: [unsplash("1738898101611-2a9a3d4c75b5", "H0xWU9LdvQY", "wei")],
  },
];
