// La aplicación instalable: registro del service worker (sw.js), actualizaciones,
// aviso de falta de conexión y botón para instalar. Se carga en todas las páginas.

const INTERVALO_VERSION = 60 * 60 * 1000;

function estaInstalada() {
  return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
}

// Actualizaciones

function avisarVersionNueva(registro) {
  if (document.getElementById("version-nueva")) return;
  document.body.insertAdjacentHTML("beforeend", `<div class="version-nueva" id="version-nueva" role="status">
    <span>Hay una versión nueva.</span><button type="button">Actualizar</button></div>`);
  document.querySelector("#version-nueva button").addEventListener("click", ({ currentTarget }) => {
    currentTarget.disabled = true;
    navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true });
    // Si otra pestaña ya la activó, alcanza con recargar.
    if (registro.waiting) registro.waiting.postMessage("actualizar");
    else location.reload();
  });
}

async function registrarAplicacion() {
  const registro = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
  const revisar = () => { if (registro.waiting && navigator.serviceWorker.controller) avisarVersionNueva(registro); };
  revisar();
  registro.addEventListener("updatefound", () => registro.installing?.addEventListener("statechange", revisar));
  // Una aplicación instalada puede quedar abierta varios días.
  let ultima = Date.now();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || Date.now() - ultima < INTERVALO_VERSION) return;
    ultima = Date.now();
    registro.update().catch(() => {});
  });
}
// Después de cargar, para no competir con la página.
if ("serviceWorker" in navigator) window.addEventListener("load", () => registrarAplicacion().catch((error) => console.warn("La aplicación no se pudo guardar.", error)));

// Conexión. Sin ella no se guarda nada para enviar después: podría repetirse o
// llegar cuando ya no corresponde. Los botones de enviar quedan frenados.

function mostrarConexion() {
  document.getElementById("franja-conexion")?.remove();
  if (navigator.onLine) return;
  document.getElementById("encabezado")?.insertAdjacentHTML("afterend", `<p class="franja-conexion" id="franja-conexion" role="status">
    ${Icono("wifi-off")}<span>Sin conexión. Podés leer lo que ya está abierto, pero no publicar ni enviar.</span></p>`);
}
window.addEventListener("online", mostrarConexion);
window.addEventListener("offline", mostrarConexion);
mostrarConexion();

document.addEventListener("submit", (evento) => {
  if (navigator.onLine || evento.target.method === "dialog" || evento.target.getAttribute("role") === "search") return;
  evento.preventDefault();
  evento.stopImmediatePropagation();
  mostrarAviso("Sin conexión: no se envió nada. Lo que escribiste sigue acá");
}, true);

// Instalación. El navegador avisa si se puede con un botón; en iPhone hay que
// hacerlo a mano (instalar.html).

let pedidoDeInstalacion = null;

function mostrarInstalacion() {
  document.querySelectorAll("[data-invita-instalar]").forEach((bloque) => { bloque.hidden = estaInstalada(); });
  document.querySelectorAll("[data-instalar]").forEach((boton) => { boton.hidden = !pedidoDeInstalacion || estaInstalada(); });
  document.querySelectorAll("[data-ya-instalada]").forEach((bloque) => { bloque.hidden = !estaInstalada(); });
}

window.addEventListener("beforeinstallprompt", (evento) => {
  evento.preventDefault();
  pedidoDeInstalacion = evento;
  mostrarInstalacion();
});
window.addEventListener("appinstalled", () => {
  pedidoDeInstalacion = null;
  mostrarInstalacion();
  mostrarAviso("Listo: ya está en tu dispositivo");
});
document.addEventListener("click", async ({ target }) => {
  if (!target.closest("[data-instalar]") || !pedidoDeInstalacion) return;
  const pedido = pedidoDeInstalacion;
  pedidoDeInstalacion = null; // Cada aviso del navegador sirve una sola vez.
  await pedido.prompt();
  mostrarInstalacion();
});
mostrarInstalacion();
