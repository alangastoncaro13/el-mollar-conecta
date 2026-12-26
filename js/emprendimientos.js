// Respaldo del directorio, para cuando la base de datos no responde.
//
// Los datos que valen están en la base: se cambian desde el panel de
// administración (admin.html). Si cambia algo importante, conviene copiarlo acá.
// "id" es la clave y "categoria" apunta al id de una categoría.

const CATEGORIAS = [
  { id: "gastronomia", nombre: "Gastronomía y alimentos", icono: "utensils", color: "terracota" },
  { id: "comercios", nombre: "Comercios", icono: "store", color: "oliva" },
  { id: "hogar-jardin", nombre: "Hogar y jardín", icono: "flower", color: "salvia" },
  { id: "tecnologia", nombre: "Tecnología y automatización", icono: "cpu", color: "marron" },
  { id: "profesionales", nombre: "Servicios profesionales", icono: "briefcase", color: "arena" },
  { id: "salud", nombre: "Salud y bienestar", icono: "heart-pulse", color: "terracota" },
  { id: "construccion", nombre: "Construcción y mantenimiento", icono: "hammer", color: "marron" },
  { id: "educacion", nombre: "Educación y capacitaciones", icono: "graduation-cap", color: "verde" },
  { id: "logistica", nombre: "Logística y envíos", icono: "package", color: "verde" },
  { id: "otros", nombre: "Otros", icono: "shapes", color: "arena" },
];

// Obligatorios: id, nombre, categoria y resumen.
// Opcionales (si faltan, la ficha no los muestra):
//   lema         frase corta para la pantalla de inicio (si falta, usa el resumen)
//   descripcion  texto ampliado
//   modalidad    cómo trabaja, por ejemplo "Con turno previo"
//   ofrece       lista de productos o servicios
//   horarios     texto, por ejemplo "Lunes a viernes de 9 a 13"
//   zona         zona de atención
//   web          dirección completa de su página, con https://
//   contactos    solo los autorizados por su responsable, por ejemplo
//                [{ tipo: "whatsapp", valor: "+54 9 ..." }]
//                tipo puede ser: whatsapp, telefono, correo o instagram
//   portada      imagen, por ejemplo "assets/fotos/nombre.jpg"
//   portadaIlustrativa  true si la imagen no es una foto real del emprendimiento
//   logo         imagen cuadrada
//   icono        reemplaza al icono de la categoría
//   proximaApertura     true si todavía no abrió su página
//
// El orden de esta lista no importa: el sitio los muestra siempre por orden
// alfabético, sin prioridad para ninguno.
const EMPRENDIMIENTOS = [
  {
    id: "drugstore-el-mollar",
    nombre: "Drugstore El Mollar",
    categoria: "comercios",
    resumen: "Productos de consumo cotidiano, promociones y encargos.",
    lema: "Productos, promociones y encargos",
    icono: "shopping-cart",
    web: "https://drugstoremollar1.github.io/",
  },
  {
    id: "soluciones-tecnologicas",
    nombre: "Soluciones Tecnológicas",
    categoria: "tecnologia",
    resumen: "Diseño e instalación de soluciones personalizadas para hogares, jardines y espacios productivos.",
    lema: "Domótica, hidroponía, riego automatizado y capacitaciones",
    ofrece: [
      "Domótica residencial",
      "Hidroponía",
      "Riego automatizado",
      "Gestión inteligente del agua",
      "Capacitaciones",
    ],
    icono: "leaf",
    web: "https://soluciones-tecnologicas.alangastoncaro13.workers.dev/",
    portada: "assets/fotos/cultivo.webp",
    portadaIlustrativa: true,
  },
  {
    id: "envios-el-mollar",
    nombre: "Envíos El Mollar",
    categoria: "logistica",
    resumen: "Compras, encargos, retiros y entregas programadas.",
    lema: "Compras, retiros y entregas programadas",
    descripcion: "Servicio de logística local pensado para facilitar las compras, los retiros y las entregas de los vecinos de El Mollar, conectando el barrio con Cerrillos y Salta capital.",
    modalidad: "Al comienzo va a trabajar con solicitudes y recorridos programados, sujetos a disponibilidad y a la evaluación de cada pedido.",
    ofrece: [
      "Compras y mandados personalizados",
      "Retiro de compras previamente abonadas",
      "Retiro de encomiendas",
      "Entrega de paquetes",
      "Envíos entre vecinos",
      "Delivery gastronómico",
      "Distribución para comercios y emprendimientos",
      "Recorridos programados hacia Salta capital y Cerrillos",
    ],
    web: "https://envios-el-mollar.alangastoncaro13.workers.dev/",
    portada: "assets/fotos/paquete.webp",
    portadaIlustrativa: true,
  },
];
