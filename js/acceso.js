// Pide una cuenta para las acciones que la necesitan y, después de ingresar,
// deja a la persona donde estaba. Mirar sigue siendo libre.
//
// Tiene que cargarse antes que el archivo que arma la página, para revisar cada
// vista antes de que se muestre. Es una ayuda de la interfaz: los permisos los
// controla la base de datos.

const VISTAS_CON_CUENTA = {
  "viajes.html": { ofrecer: "ofrecer un viaje", solicitar: "solicitar un viaje", editar: "editar un viaje" },
  "ayuda.html": { publicar: "publicar en Ayuda vecinal", editar: "editar una publicación" },
  "clasificados.html": {
    publicar: "publicar un clasificado",
    editar: "editar un clasificado",
    guardados: "ver tus favoritos",
    "mis-clasificados": "administrar tus clasificados",
  },
  "actividades.html": {
    proponer: "proponer una actividad",
    editar: "editar una actividad",
    "mis-actividades": "ver tus actividades",
  },
};

// Botones y formularios que se usan dentro de una vista pública.
const CLICS_CON_CUENTA = [
  ["[data-guardar]", "guardar favoritos"],
  ["[data-flujo]", "coordinar con otros vecinos"],
  [".contactar > summary", "escribir en privado"],
  [".reporte > summary", "enviar un reporte"],
];
const ENVIOS_CON_CUENTA = [
  ["[data-responder]", "coordinar un viaje"],
  ["[data-participar]", "inscribirte en una actividad"],
];

const CLAVE_ACCION = "mollar-accion";
const dialogoCuenta = document.createElement("dialog");
dialogoCuenta.className = "dialogo-cuenta";
dialogoCuenta.setAttribute("aria-labelledby", "titulo-dialogo-cuenta");
document.body.append(dialogoCuenta);

// Con el registro cerrado no se ofrece algo que no se puede hacer.
const EXPLICACION_CUENTA = REGISTRO_ABIERTO
  ? "Es gratis."
  : "Estamos en prueba con un grupo reducido de vecinos: por ahora las cuentas se crean con una invitación.";

function OpcionesDeCuenta(volver) {
  return `<div class="dialogo-cuenta__acciones">
    <a class="boton" href="${texto(enlaceCuenta("ingresar", volver))}">Ingresar</a>
    ${REGISTRO_ABIERTO ? `<a class="boton boton--secundario" href="${texto(enlaceCuenta("crear", volver))}">Crear cuenta</a>` : ""}
  </div>`;
}

function pedirCuenta(accion, volver, selector = "") {
  sessionStorage.setItem(CLAVE_ACCION, JSON.stringify({ volver, selector }));
  dialogoCuenta.innerHTML = `
    <h2 id="titulo-dialogo-cuenta">Para ${texto(accion)} necesitás una cuenta</h2>
    <p>${EXPLICACION_CUENTA} Cuando ingreses, volvés a este mismo lugar.</p>
    ${OpcionesDeCuenta(volver)}
    <form method="dialog"><button class="enlace" type="submit">Seguir mirando</button></form>`;
  dialogoCuenta.showModal();
}

// Si la vista pedida necesita una cuenta, devuelve para qué.
function motivoDeVista(hash) {
  const pagina = VISTAS_CON_CUENTA[location.pathname.split("/").pop()] || {};
  const vista = hash.slice(1).split("/")[0];
  return Object.hasOwn(pagina, vista) ? pagina[vista] : "";
}

function faltaCuenta() {
  return cuentasActivas() && !hayIngreso() && !ES_DEMO;
}

const motivoInicial = motivoDeVista(location.hash);
if (motivoInicial && faltaCuenta()) {
  const volver = direccionActual();
  history.replaceState(null, "", "#lista");
  pedirCuenta(motivoInicial, volver);
}

window.addEventListener("hashchange", (evento) => {
  const motivo = motivoDeVista(location.hash);
  if (!motivo || !faltaCuenta()) return;
  evento.stopImmediatePropagation();
  const volver = direccionActual();
  history.replaceState(null, "", new URL(evento.oldURL).hash || "#lista");
  pedirCuenta(motivo, volver);
});

// Un selector que vuelve a encontrar el mismo botón al regresar.
function selectorDe(elemento, base) {
  const { guardar, flujo } = elemento.dataset;
  if (guardar) return `[data-guardar="${CSS.escape(guardar)}"]`;
  if (flujo) return `[data-flujo="${CSS.escape(flujo)}"]`;
  return elemento.matches("form") ? `${base} [type="submit"]` : base;
}

function frenar(evento, lista) {
  if (!faltaCuenta()) return;
  const regla = lista.find(([selector]) => evento.target.closest(selector));
  if (!regla) return;
  evento.preventDefault();
  evento.stopImmediatePropagation();
  const [base, accion] = regla;
  pedirCuenta(accion, direccionActual(), selectorDe(evento.target.closest(base), base));
}

document.addEventListener("click", (evento) => frenar(evento, CLICS_CON_CUENTA), true);
document.addEventListener("submit", (evento) => frenar(evento, ENVIOS_CON_CUENTA), true);

// Formularios completos que necesitan una cuenta.
document.querySelectorAll("[data-con-cuenta]").forEach((bloque) => {
  if (!faltaCuenta()) return;
  bloque.hidden = true;
  const nivel = document.querySelector("main > h1") ? "h2" : "h1";
  bloque.insertAdjacentHTML("beforebegin", `<section class="aviso-cuenta">
    <${nivel}>Para ${texto(bloque.dataset.conCuenta)} necesitás una cuenta</${nivel}>
    <p>${EXPLICACION_CUENTA} Cuando ingreses, volvés a esta página.</p>
    ${OpcionesDeCuenta(direccionActual())}
  </section>`);
});

// De vuelta con la sesión iniciada: lleva al botón que se había tocado. No lo
// aprieta solo, así nadie hace algo sin querer.
function retomarAccion() {
  let accion = null;
  try {
    accion = JSON.parse(sessionStorage.getItem(CLAVE_ACCION));
  } catch { /* Un valor dañado se ignora. */ }
  if (!accion || !hayIngreso()) return;
  sessionStorage.removeItem(CLAVE_ACCION);
  if (accion.volver !== direccionActual()) return;
  if (!accion.selector) {
    mostrarAviso("Ya ingresaste. Podés continuar");
    return;
  }

  const enfocar = () => {
    const boton = document.querySelector(accion.selector);
    if (!boton?.getClientRects().length) return false;
    boton.scrollIntoView({ block: "center" });
    boton.focus({ preventScroll: true, focusVisible: true });
    mostrarAviso("Ya ingresaste. Tocá el botón marcado para continuar");
    return true;
  };
  if (enfocar()) return;
  const observador = new MutationObserver(() => { if (enfocar()) observador.disconnect(); });
  observador.observe(document.querySelector("main"), { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
  setTimeout(() => observador.disconnect(), 4000);
}
window.addEventListener("load", retomarAccion);
