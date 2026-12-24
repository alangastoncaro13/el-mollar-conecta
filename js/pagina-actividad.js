// mi-actividad.html: solicitudes enviadas y recibidas, y participaciones.

const ESTADOS_MOVIMIENTO = {
  pendiente: { nombre: "Pendiente", tono: "arena" },
  aceptada: { nombre: "Aceptada", tono: "oliva" },
  espera: { nombre: "Lista de espera", tono: "marron" },
  interesada: { nombre: "Interés registrado", tono: "salvia" },
  rechazada: { nombre: "No aceptada", tono: "terracota" },
  cancelada: { nombre: "Cancelada", tono: "terracota" },
};

// Qué pasó, según quién lo mira y el módulo.
const FRASES_MOVIMIENTO = {
  viajes: ["pidió coordinar tu viaje", "Le escribiste a"],
  ayuda: ["respondió a tu publicación", "Le respondiste a"],
  actividades: ["se anotó en tu actividad", "Te anotaste con"],
};

function Movimiento({ publicacion, modulo, titulo, recibida, con, estado, cantidad, cambio }) {
  const { icono, color } = MODULOS[modulo];
  const [recibe, envia] = FRASES_MOVIMIENTO[modulo];
  const nombre = `<strong>${texto(con || "Una cuenta eliminada")}</strong>`;
  return `<li class="fila${recibida && estado === "pendiente" ? " fila--nueva" : ""}">
    <a class="fila__enlace" href="${enlacePublicacion(modulo, publicacion)}">
      <span class="fila__icono tono-${color}">${Icono(icono)}</span>
      <span class="fila__datos">
        <span>${texto(titulo)}</span>
        <span>${recibida ? `${nombre} ${recibe}` : `${envia} ${nombre}`}${cantidad > 1 ? `, ${cantidad} lugares` : ""}</span>
        <small>${momentoLegible(cambio)}</small>
      </span>
    </a>
    ${Estado(ESTADOS_MOVIMIENTO[estado])}
  </li>`;
}

async function mostrarActividad() {
  const movimientos = await Conexion.llamar("mis_movimientos");
  const lista = (id, elegidos, vacio) => mostrar(id, elegidos.map(Movimiento).join("") || `<li class="campo__ayuda">${vacio}</li>`);
  const activos = movimientos.filter(({ vigente, estado }) => vigente && !["rechazada", "cancelada"].includes(estado));
  const porResponder = activos.filter(({ recibida, estado }) => recibida && estado === "pendiente");
  lista("por-responder", porResponder, "Nada por ahora.");
  lista("en-curso", activos.filter((movimiento) => !porResponder.includes(movimiento)), "No tenés nada en curso. Podés <a class=\"enlace\" href=\"explorar.html\">explorar</a> lo que publicaron otros vecinos.");
  lista("anteriores", movimientos.filter((movimiento) => !activos.includes(movimiento)), "Todavía no hay.");
}

if (hayIngreso()) intentar(mostrarActividad);
document.addEventListener("visibilitychange", () => { if (!document.hidden && hayIngreso()) mostrarActividad().catch(() => {}); });
