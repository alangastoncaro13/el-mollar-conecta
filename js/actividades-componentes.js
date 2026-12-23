// Componentes de Actividades. Reciben datos y devuelven HTML.
// Usan texto() e Icono() de components.js, las piezas de comunidad.js y
// Campo(), Casilla() y BloqueFicha() de componentes-directorio.js.

const MOTIVOS_REPORTE_ACTIVIDAD = [
  "Actividad ilegal o peligrosa",
  "Discriminación o trato irrespetuoso",
  "Información falsa o engañosa",
  "Actividad comercial sin identificar",
  "Datos personales o de menores a la vista",
  "Otro",
];

function enlaceActividad({ id }) {
  return `#actividad/${encodeURIComponent(id)}`;
}

function horarioLegible({ desde, hasta }) {
  return `${desde} a ${hasta} h`;
}

function EstadosActividad(actividad) {
  const nombres = esGrupo(actividad) ? ESTADOS_GRUPO : ESTADOS_ACTIVIDAD;
  return estadosDeActividad(actividad).map((estado) => Estado(nombres[estado])).join("");
}

// Sin foto se usa el color y el icono de la categoría.
function FotoActividad({ imagen, categoria }, ancho, alto, propiedades = 'alt="" loading="lazy"') {
  const { color, icono } = categoriaActividad(categoria);
  return imagen
    ? `<img src="${texto(direccionFoto(imagen, ancho, alto))}" ${propiedades}>`
    : `<span class="sin-foto tono-${color}">${Icono(icono)}</span>`;
}

// Las comerciales se identifican siempre, también si son gratuitas.
function EtiquetaOrigen(actividad) {
  const comercial = esComercial(actividad);
  return `<span class="origen${comercial ? " origen--comercial" : ""}">${Icono(comercial ? "store" : "users")}${comercial ? "Comercial" : "Comunitaria"}</span>`;
}

function CuandoActividad(actividad) {
  const proxima = proximaFecha(actividad);
  const fecha = proxima || actividad.fecha;
  if (!fecha) return `${recurrenciaLegible(actividad)}, sin fecha todavía`;
  const cuando = `${fechaLegible(fecha)}, ${horarioLegible(actividad)}`;
  return actividad.recurrencia && proxima ? `${recurrenciaLegible(actividad)}<br>Próxima: ${cuando.charAt(0).toLowerCase()}${cuando.slice(1)}` : cuando;
}

function ParticipantesLegible(actividad) {
  const cantidad = cantidadDePersonas(actividad);
  if (esGrupo(actividad)) return plural(cantidad, "persona interesada", "personas interesadas");
  const participantes = plural(cantidad, "participante", "participantes");
  if (!actividad.cupo) return `${participantes}, sin límite de cupo`;
  const libres = lugaresDisponibles(actividad);
  return `${participantes} de ${actividad.cupo} · ${libres ? plural(libres, "lugar libre", "lugares libres") : "lista de espera"}`;
}

function TarjetaActividad(actividad) {
  const { titulo, categoria, zona, propia } = actividad;
  return `<li class="actividad">
    <div class="actividad__foto">
      ${FotoActividad(actividad, 640, 400)}
      <div class="actividad__estados">${EstadosActividad(actividad)}</div>
    </div>
    <div class="actividad__datos">
      <p class="tarjeta__categoria">${texto(categoriaActividad(categoria).nombre)}</p>
      <h3><a href="${enlaceActividad(actividad)}">${texto(titulo)}</a></h3>
      <ul class="viaje__datos">
        ${Dato("calendar", CuandoActividad(actividad))}
        ${Dato("map-pin", texto(zona))}
        ${Dato("banknote", costoLegible(actividad))}
        ${Dato("users", ParticipantesLegible(actividad))}
      </ul>
      <div class="actividad__pie">${EtiquetaOrigen(actividad)}<span class="viaje__demo">${propia ? "Tu prueba" : "Ejemplo"}</span></div>
      <span class="boton viaje__accion" aria-hidden="true">Ver detalles</span>
    </div>
  </li>`;
}

// Fila compacta para el calendario y "Mis actividades".
// fecha: opcional. Con ella muestra solo el horario de ese día.
function FilaActividad(actividad, { fecha, detalle = "" } = {}) {
  return `<li class="fila-actividad">
    <div class="fila-actividad__foto">${FotoActividad(actividad, 200, 200)}</div>
    <div>
      <p>${EstadosActividad(actividad)}</p>
      <h3><a href="${enlaceActividad(actividad)}">${texto(actividad.titulo)}</a></h3>
      <p>${fecha ? `${horarioLegible(actividad)} · ${costoLegible(actividad)}` : CuandoActividad(actividad)}</p>
      <p>${detalle || `${texto(actividad.zona)} · ${esComercial(actividad) ? "Comercial" : "Comunitaria"} · ${actividad.propia ? "Tu prueba" : "Ejemplo"}`}</p>
    </div>
  </li>`;
}

function SeccionActividades(titulo, ayuda, actividades) {
  return actividades.length ? `<section class="seccion-actividades">
    <h2>${titulo}</h2>
    <p class="campo__ayuda">${ayuda}</p>
    <ul class="lista-actividades">${actividades.map(TarjetaActividad).join("")}</ul>
  </section>` : "";
}

// accion: HTML opcional con un botón o enlace.
function SinActividades(mensaje, accion = "") {
  return `<div class="sin-resultados"><p>${mensaje}</p>${accion}</div>`;
}

// Calendario

function mesLegible(mes) {
  const nombre = new Date(`${mes}-15T12:00:00Z`).toLocaleDateString("es-AR", { month: "long", year: "numeric", timeZone: "UTC" });
  return nombre.charAt(0).toUpperCase() + nombre.slice(1);
}

function DiaCalendario({ fecha, actividades }, elegida) {
  const numero = Number(fecha.slice(8));
  const hoy = fecha === ahoraEnSalta().slice(0, 10) ? " calendario__dia--hoy" : "";
  if (!actividades.length) return `<span class="calendario__dia${hoy}">${numero}</span>`;
  const colores = actividades.slice(0, 3).map(({ categoria }) => `<i class="tono-${categoriaActividad(categoria).color}"></i>`).join("");
  return `<button class="calendario__dia calendario__dia--con${hoy}" type="button" data-dia="${fecha}" aria-pressed="${fecha === elegida}"
    aria-label="${fechaLegible(fecha)}: ${plural(actividades.length, "actividad", "actividades")}">${numero}<span class="calendario__puntos">${colores}</span></button>`;
}

function Calendario(dias, mes, elegida, { anterior, siguiente }) {
  const lugar = (numeroDeDia(dias[0].fecha) + 6) % 7;
  const delDia = dias.find(({ fecha }) => fecha === elegida);
  const boton = (cambio, nombre, icono, habilitado) => `<button class="guardar" type="button" data-mes="${cambio}" aria-label="${nombre}"${habilitado ? "" : " disabled"}>${Icono(icono)}</button>`;
  return `<div class="calendario">
    <div class="calendario__mes">
      <div class="calendario__titulo">
        ${boton(-1, "Mes anterior", "chevron-left", anterior)}
        <h2 id="titulo-mes" aria-live="polite">${mesLegible(mes)}</h2>
        ${boton(1, "Mes siguiente", "chevron-right", siguiente)}
      </div>
      <div class="calendario__dias">
        ${["lun", "mar", "mié", "jue", "vie", "sáb", "dom"].map((dia) => `<span class="calendario__nombre" aria-hidden="true">${dia}</span>`).join("")}
        ${'<span class="calendario__vacio"></span>'.repeat(lugar)}
        ${dias.map((dia) => DiaCalendario(dia, elegida)).join("")}
      </div>
    </div>
    <div class="calendario__detalle" aria-live="polite">
      ${delDia
    ? `<h3>${fechaLegible(elegida)}</h3><ul class="filas-actividades">${delDia.actividades.map((actividad) => FilaActividad(actividad, { fecha: elegida })).join("")}</ul>`
    : '<p class="campo__ayuda">No hay actividades con fecha en este mes.</p>'}
    </div>
  </div>`;
}

// Detalle

function OrganizadorActividad(actividad) {
  const { organizador, propia } = actividad;
  const emprendimiento = organizador.emprendimiento && buscarEmprendimiento(organizador.emprendimiento);
  const quien = emprendimiento
    ? "Emprendimiento del directorio local."
    : (esComercial(actividad) ? "Actividad comercial de un particular." : "Actividad comunitaria, organizada entre vecinos.");
  return `<p><strong>${texto(organizador.nombre)}</strong>${propia && organizador.nombre !== "Vos" ? " (vos)" : ""}</p>
    <p class="campo__ayuda">${quien} El Mollar Conecta no organiza esta actividad ni verificó a quien la publica.</p>
    ${emprendimiento ? `<a class="boton boton--secundario" href="${enlaceFicha(emprendimiento)}">${Icono("store")}Ver su ficha comercial</a>` : ""}`;
}

// Lo que ve quien quiere participar. Hoy no se envía nada.
function Participar(actividad) {
  const grupo = esGrupo(actividad);
  const mia = actividad.solicitudes.find(({ nombre, estado }) => nombre === "Vos" && !["cancelada", "rechazada"].includes(estado));
  if (mia) {
    const mensaje = {
      pendiente: "Tu solicitud de prueba está pendiente. Abajo podés aceptarla como si organizaras.",
      espera: "Estás en la lista de espera de prueba.",
      aceptada: "Tu lugar de prueba está confirmado.",
      interesada: "Te sumaste de prueba a quienes tienen interés.",
    }[mia.estado];
    return `<div class="participar">
      <div class="administrar__titulo"><h2 id="tu-participacion">Tu participación</h2>${Estado(ESTADOS_PARTICIPACION[mia.estado])}</div>
      <p>${mensaje} <strong>Nadie la recibió.</strong></p>
      ${estaArchivada(actividad) && !grupo ? "" : BotonFlujo("cancelar-participacion", grupo ? "Ya no me interesa" : "Cancelar mi participación", { solicitud: mia.id, secundario: true })}
    </div>`;
  }
  if (!recibeParticipantes(actividad)) {
    return actividad.proximamente && !actividad.cierre
      ? `<p class="nota">${Icono("clock")}<span>Las inscripciones todavía no abrieron.</span></p>` : "";
  }
  const espera = !grupo && vaAListaDeEspera(actividad);
  return `<form class="participar" data-participar>
    <h2 id="tu-participacion">${espera ? "Cupos completos" : (grupo ? "¿Te sumás al grupo?" : "¿Querés venir?")}</h2>
    ${espera ? "<p>Podés anotarte en la lista de espera.</p>" : ""}
    ${grupo ? "" : Campo({ id: "participar-personas", etiqueta: "¿Cuántos van?", ayuda: actividad.publico === "adultos" ? "" : "Contá a los chicos, sin escribir sus nombres.", control: `<select id="participar-personas" name="personas">${opciones(Array.from({ length: LIMITES_ACTIVIDADES.personas }, (_, i) => [String(i + 1), plural(i + 1, "persona", "personas")]))}</select>` })}
    ${actividad.publico === "adultos" ? "" : Casilla({ nombre: "responsable", etiqueta: "Si van menores, soy su adulto responsable o tengo su autorización, y los acompaño.", requerida: true })}
    <button class="boton boton--grande" type="submit">${grupo ? "Me interesa" : (espera ? "Anotarme en la lista de espera" : "Quiero participar")}</button>
    <p class="campo__ayuda">Es una prueba: no te inscribe ni le avisa a nadie.</p>
  </form>`;
}

function SolicitudActividad({ id, nombre, personas, estado }, actividad) {
  const botones = [];
  if (!estaArchivada(actividad) && ["pendiente", "espera"].includes(estado)) {
    const entra = personas <= lugaresDisponibles(actividad);
    botones.push(BotonFlujo("aceptar", "Confirmar", { solicitud: id, deshabilitado: !entra }));
    if (estado === "pendiente" && !entra) botones.push(BotonFlujo("pasar-a-espera", "A lista de espera", { solicitud: id, secundario: true }));
    botones.push(BotonFlujo("rechazar", "No aceptar", { solicitud: id, secundario: true }));
  }
  return `<li class="solicitud">
    <p><strong>${texto(nombre)}</strong>${esGrupo(actividad) ? "" : ` · ${plural(personas, "persona", "personas")}`}</p>
    ${Estado(ESTADOS_PARTICIPACION[estado])}
    ${botones.length ? `<div class="botones-viaje">${botones.join("")}</div>` : ""}
  </li>`;
}

function AccionesOrganizador(actividad) {
  const { propia, id, recurrencia, proximamente, grupo } = actividad;
  const editar = propia ? `<a class="boton" href="#editar/${encodeURIComponent(id)}">${Icono("pencil")}${esGrupo(actividad) ? "Editar o ponerle fecha" : "Editar o reprogramar"}</a>` : "";
  if (esGrupo(actividad)) {
    return editar + Object.entries(ESTADOS_GRUPO).filter(([estado]) => estado !== grupo)
      .map(([estado, { nombre }]) => BotonFlujo(`grupo-${estado}`, `Pasar a: ${nombre}`, { secundario: true })).join("");
  }
  if (estaArchivada(actividad)) return "";
  return [
    editar,
    proximamente ? BotonFlujo("abrir-inscripciones", "Abrir inscripciones") : "",
    recurrencia ? BotonFlujo("suspender-proxima", "Suspender solo la próxima fecha", { secundario: true }) : "",
    BotonFlujo("finalizar", "Finalizar y archivar", { secundario: true }),
  ].join("");
}

// En las propias organiza la persona. En los ejemplos, muestra cómo lo ve
// quien organiza, para poder probar el recorrido completo.
function Organizar(actividad) {
  const { propia, solicitudes, avisos } = actividad;
  const grupo = esGrupo(actividad);
  const archivada = !grupo && estaArchivada(actividad);
  return `<section class="coordinacion" aria-labelledby="titulo-organizacion">
    <h2 id="titulo-organizacion">${propia ? "Organizar" : "Así lo ve quien organiza"}</h2>
    <p class="nota">${Icono("info")}<span><strong>Demostración.</strong> Podés probar todo el recorrido. Nadie recibe nada y se borra al recargar la página.</span></p>
    ${archivada ? `<p class="nota">${Icono("lock")}<span>Está archivada: ya no aparece en el listado.</span></p>` : ""}
    <div class="partes">
      <div class="parte">
        <h3>${grupo ? "Personas interesadas" : "Solicitudes y participantes"}</h3>
        <p class="campo__ayuda">${ParticipantesLegible(actividad)}. Los nombres los ve solo quien organiza.</p>
        ${solicitudes.length ? `<ul class="solicitudes">${solicitudes.map((solicitud) => SolicitudActividad(solicitud, actividad)).join("")}</ul>` : ""}
        ${propia && recibeParticipantes(actividad) ? `<div class="botones-viaje">${BotonFlujo("simular", grupo ? "Simular un interesado" : "Simular una solicitud", { secundario: true })}</div>` : ""}
      </div>
      ${archivada ? "" : `<div class="parte">
        <h3>Administrar</h3>
        <div class="botones-viaje">${AccionesOrganizador(actividad)}</div>
        <form class="comunicar" data-comunicar>
          ${Campo({ id: "novedad", etiqueta: "Comunicar una novedad", control: '<textarea id="novedad" name="mensaje" rows="2" maxlength="200" required data-publico></textarea>' })}
          <button class="boton boton--secundario" type="submit">${Icono("megaphone")}Agregar novedad de prueba</button>
        </form>
        ${grupo ? "" : `<details class="eliminar">
          <summary>${Icono("trash-2")}Cancelar la actividad</summary>
          <p>Deja de recibir participantes y pasa al archivo. No se puede deshacer.</p>
          ${BotonFlujo("cancelar", "Sí, cancelar")}
        </details>`}
      </div>`}
    </div>
    ${AvisosFuturos(avisos)}
  </section>`;
}

function AccesoRelacionado({ enlace, icono, titulo, detalle }) {
  return `<a class="acceso-condiciones acceso-comercios" href="${enlace}">
    ${Icono(icono)}<span><strong>${titulo}</strong>${detalle}</span>${Icono("chevron-right")}
  </a>`;
}

function DetalleActividad(actividad) {
  const { titulo, categoria, modalidad, descripcion, zona, publico, requisitos, materiales, imagen, novedades, propia, arancel, suspendidas } = actividad;
  const hoy = ahoraEnSalta().slice(0, 10);
  const suspendidasFuturas = suspendidas.filter((fecha) => fecha >= hoy).map(fechaCorta);
  return `
    <div class="detalle-actividad">
      <figure class="detalle-actividad__foto">
        ${FotoActividad(actividad, 1200, 800, 'alt=""')}
        ${imagen ? `<figcaption>${CreditoFoto(imagen)}</figcaption>` : ""}
      </figure>
      <article class="detalle-clasificado__datos">
        <div class="viaje__encabezado">${EtiquetaDemo(actividad)}${EtiquetaOrigen(actividad)}</div>
        <p class="actividad__estados">${EstadosActividad(actividad)}</p>
        <div>
          <p class="tarjeta__categoria">${texto(categoriaActividad(categoria).nombre)} · ${MODALIDADES[modalidad].nombre}</p>
          <h1>${texto(titulo)}</h1>
        </div>
        <ul class="viaje__datos">
          ${Dato("calendar", CuandoActividad(actividad))}
          ${Dato("clock", suspendidasFuturas.length && `Sin encuentro: ${enumerar(suspendidasFuturas)}`)}
          ${Dato("map-pin", `${texto(zona)} <span class="campo__ayuda">(aproximado)</span>`)}
          ${Dato("banknote", `${costoLegible(actividad)}${arancel ? '. <span class="campo__ayuda">Se paga directo a quien organiza.</span>' : ""}`)}
          ${Dato("users", ParticipantesLegible(actividad))}
          ${Dato("baby", publico === "adultos" ? "" : `${PUBLICOS[publico]}${publico === "todos" ? ". Los menores, con un adulto responsable" : ""}`)}
        </ul>
        ${propia ? "" : Participar(actividad)}
        <button class="boton boton--secundario" type="button" data-compartir>${Icono("share-2")}Compartir</button>
      </article>
    </div>
    <div class="detalle-clasificado__resto">
      ${BloqueFicha("Novedades", novedades.length && `<ul class="avisos">${novedades.map(({ fecha, mensaje }) => `<li>${Icono("megaphone")}<span><strong>${fechaCorta(fecha)}:</strong> ${texto(mensaje)}</span></li>`).join("")}</ul>`)}
      ${BloqueFicha("De qué se trata", `<p class="ayuda__descripcion">${texto(descripcion)}</p>`)}
      ${BloqueFicha("Requisitos", requisitos && `<p class="ayuda__descripcion">${texto(requisitos)}</p>`)}
      ${BloqueFicha("Qué llevar", materiales && `<p class="ayuda__descripcion">${texto(materiales)}</p>`)}
      ${BloqueFicha("Quién organiza", OrganizadorActividad(actividad))}
    </div>
    ${Organizar(actividad)}
    <div class="detalle-clasificado__resto detalle-actividad__final">
      ${AccesoRelacionado({ enlace: "viajes.html", icono: "car-front", titulo: "¿Cómo llegar?", detalle: "Buscá un lugar en Viajes compartidos" })}
      ${categoria === "voluntariado" ? AccesoRelacionado({ enlace: "ayuda.html", icono: "handshake", titulo: "Otras formas de ayudar", detalle: "Mirá lo que se necesita en Ayuda vecinal" }) : ""}
      ${AccesoRelacionado({ enlace: "#condiciones", icono: "shield", titulo: "Participá con cuidado", detalle: "Consejos, menores y condiciones de uso" })}
      ${propia ? "" : Reporte(MOTIVOS_REPORTE_ACTIVIDAD)}
    </div>`;
}
