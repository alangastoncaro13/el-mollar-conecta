// Ejemplos de la demostración: viajes.html?demo, ayuda.html?demo,
// clasificados.html?demo y actividades.html?demo. Es el único lugar del sitio
// con publicaciones inventadas y no se carga nunca fuera de la demostración.
//
// Las fechas se cuentan desde hoy ("enDias", "haceDias"), para que no venzan.
// Al final se convierten a la forma en que las devuelve la base de datos.

const EJEMPLOS = (() => {
  const foto = (id, pagina, autor) => ({ src: `https://images.unsplash.com/photo-${id}`, pagina: `https://unsplash.com/photos/${pagina}`, autor });
  const confirmadas = (...personas) => personas.map(([nombre, cantidad = 1]) => ({ nombre, personas: cantidad, estado: "aceptada" }));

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

  const EJEMPLOS_CLASIFICADOS = [
    {
      id: "ejemplo-mesa", tipo: "vendo", categoria: "hogar", nombre: "Lucía", haceDias: 0,
      titulo: "Mesa redonda de madera",
      descripcion: "Mesa para cuatro personas. Tiene alguna marca de uso en la tapa, casi no se nota. Las sillas no están incluidas.",
      condicion: "buen-estado", precio: 180000, moneda: "ARS", negociable: true,
      zona: "Cerca de la plaza", entregas: ["retiro"], detalles: { medidas: "110 cm de diámetro", material: "Madera" },
      fotos: [foto("1605239435870-67df4c54a0b3", "fkugMBhVf1c", "Mark Farías")],
    },
    {
      id: "ejemplo-suculentas", tipo: "regalo", categoria: "jardin", nombre: "Elena", haceDias: 0,
      titulo: "Suculentas para trasplantar",
      descripcion: "Se me multiplicaron y ya no tengo lugar. Regalo varias, con su maceta chica. Necesitan sol y poco riego.",
      condicion: "no-corresponde", zona: "Zona norte del barrio", entregas: ["retiro", "encuentro"], detalles: {},
      fotos: [
        foto("1551893665-f843f600794e", "OSRpN1D52EM", "Angèle Kamp"),
        foto("1623804322653-ef9afccae982", "IMLnjVPyn8M", "Itzel Reyes"),
      ],
    },
    {
      id: "ejemplo-bicicleta", tipo: "vendo", categoria: "deportes", nombre: "Martín", haceDias: 1,
      titulo: "Bicicleta de paseo con canasto",
      descripcion: "Rodado 26, con cubiertas nuevas. Anda muy bien para moverse por el barrio.",
      condicion: "buen-estado", precio: 145000, moneda: "ARS", negociable: false,
      zona: "Cerca de la entrada del barrio", entregas: ["retiro", "barrio"], detalles: { medidas: "Rodado 26" },
      fotos: [foto("1523740856324-f2ce89135981", "Lpqg7ypu2B4", "Chris Barbalis")],
    },
    {
      id: "ejemplo-taladro", tipo: "intercambio", categoria: "herramientas", nombre: "Hugo", haceDias: 2,
      titulo: "Taladro inalámbrico",
      descripcion: "Funciona bien y la batería dura una tarde de trabajo. Lo cambio porque me quedaron dos.",
      aCambio: "Una lijadora o herramientas de jardín",
      condicion: "buen-estado", zona: "Zona sur del barrio", entregas: ["encuentro"], detalles: {},
      fotos: [foto("1504148455328-c376907d081c", "CuDoRFyTkAQ", "Quilia")],
    },
    {
      id: "ejemplo-ladrillos", tipo: "vendo", categoria: "construccion", nombre: "Raúl", haceDias: 3,
      titulo: "Ladrillos que sobraron de obra",
      descripcion: "Quedaron de una ampliación. Hay huecos y macizos. Se venden todos juntos.",
      condicion: "nuevo", precio: 95000, moneda: "ARS", negociable: true,
      zona: "Camino principal", entregas: ["retiro"], detalles: { cantidad: "Unas 200 unidades" },
      fotos: [
        foto("1559322575-2f4e66131d55", "TYiD9PaAHos", "Matt W Newman"),
        foto("1629608564457-5d74829a9e14", "O-rCs_m4dvM", "Lluvia Morales"),
      ],
    },
    {
      id: "ejemplo-notebook", tipo: "vendo", categoria: "tecnologia", nombre: "Carla", haceDias: 4, estado: "reservado",
      titulo: "Notebook para estudiar",
      descripcion: "La usé dos años para la facultad. Incluye el cargador original.",
      condicion: "como-nuevo", precio: 320, moneda: "USD", negociable: false,
      zona: "Cerca de la plaza", entregas: ["encuentro"], detalles: {},
      fotos: [foto("1663524789622-e23bb37ee7c7", "MqVtGOhaw1E", "Kelly Sikkema")],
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
      fotos: [foto("1506332088442-9e0024864f5d", "WcEowyGAItU", "Lukas Juhas")],
    },
  ];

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
  ];

  const hoy = ahoraEnSalta().slice(0, 10);
  const enFecha = (dias) => (dias === undefined ? null : sumarDias(hoy, dias));

  // Agrega lo común a los cuatro módulos.
  function ficha(modulo, { id, nombre, titulo = "", haceDias = 0, fotos = [] }, estado, solicitudes, propios) {
    const cantidades = {};
    solicitudes.forEach((solicitud) => { cantidades[solicitud.estado] = (cantidades[solicitud.estado] || 0) + solicitud.cantidad; });
    return {
      id, modulo, titulo, nombre, estado, cantidades, fotos,
      autor_id: "", publicada: enFecha(-haceDias), propia: false, guardado: false, archivada: false, oculta: false, solicitudes: [],
      ...propios,
    };
  }

  const viajes = EJEMPLOS_VIAJES.map((viaje) => ficha("viajes", viaje, "abierta",
    viaje.solicitudes.map(({ estado, lugares }) => ({ estado, cantidad: lugares })), {
      tipo: viaje.tipo, origen: viaje.origen, destino: viaje.destino, fecha: enFecha(viaje.enDias), hora: viaje.hora,
      ida_vuelta: viaje.idaVuelta, hora_regreso: viaje.horaRegreso, dias: viaje.dias || [], lugares: viaje.lugares, equipaje: viaje.equipaje,
      acepta_mandados: viaje.aceptaMandados, pasajeros: viaje.pasajeros, flexibilidad: viaje.flexibilidad, observaciones: viaje.observaciones,
    }));

  const ayuda = EJEMPLOS_AYUDA.map((publicacion) => ficha("ayuda", publicacion, publicacion.cierre || "abierta",
    publicacion.respuestas.map(({ estado }) => ({ estado, cantidad: 1 })), {
      tipo: publicacion.tipo, categoria: publicacion.categoria, descripcion: publicacion.descripcion, fecha: enFecha(publicacion.enDias),
      zona: publicacion.zona, observaciones: publicacion.observaciones, detalles: publicacion.detalles,
    }));

  const clasificados = EJEMPLOS_CLASIFICADOS.map((clasificado) => ficha("clasificados", clasificado, clasificado.estado || "activo", [], {
    tipo: clasificado.tipo, categoria: clasificado.categoria, descripcion: clasificado.descripcion, condicion: clasificado.condicion,
    precio: clasificado.precio, moneda: clasificado.moneda, negociable: clasificado.negociable, a_cambio: clasificado.aCambio,
    zona: clasificado.zona, entregas: clasificado.entregas, detalles: clasificado.detalles,
  }));

  // La primera vez que cae ese día de la semana, desde "enDias".
  function primeraFecha({ enDias, diaSemana }) {
    const fecha = enFecha(enDias);
    return !fecha || diaSemana === undefined ? fecha : sumarDias(fecha, (diaSemana - diaDeLaSemana(fecha) + 7) % 7);
  }

  const actividades = EJEMPLOS_ACTIVIDADES.map((actividad) => ficha("actividades", { ...actividad, fotos: actividad.imagen ? [actividad.imagen] : [] },
    actividad.grupo || actividad.cierre || (actividad.proximamente ? "proximamente" : "abierta"),
    actividad.solicitudes.map(({ estado, personas }) => ({ estado, cantidad: personas })), {
      modalidad: actividad.modalidad, categoria: actividad.categoria, descripcion: actividad.descripcion, organizador: actividad.organizador.nombre,
      emprendimiento_id: actividad.organizador.emprendimiento || null, fecha: primeraFecha(actividad), desde: actividad.desde, hasta: actividad.hasta,
      frecuencia: actividad.recurrencia?.frecuencia || null, dias: actividad.recurrencia?.dias || [], fin: null, suspendidas: [],
      reprogramada: Boolean(actividad.reprogramada), zona: actividad.zona, cupo: actividad.cupo || null, publico: actividad.publico,
      requisitos: actividad.requisitos || "", materiales: actividad.materiales || "", arancelada: Boolean(actividad.arancel),
      precio: actividad.arancel?.precio || null, precio_por: actividad.arancel?.por || null,
      novedades: (actividad.novedades || []).map((mensaje) => ({ fecha: hoy, mensaje })), punto_encuentro: null,
    }));

  return { viajes, ayuda, clasificados, actividades };
})();
