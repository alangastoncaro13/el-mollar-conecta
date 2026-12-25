// Lo que comparten todas las páginas: encabezado, navegación y avisos.

function mostrar(id, html) {
  document.getElementById(id).innerHTML = html;
}

function mostrarNavegacion() {
  mostrar("encabezado", Encabezado());
  mostrar("navegacion", NAVEGACION.map(ItemNavegacion).join(""));
}
mostrarNavegacion();

// Mensaje breve que se cierra solo.
const aviso = document.getElementById("aviso");
let temporizador;

function mostrarAviso(mensaje) {
  aviso.textContent = mensaje;
  aviso.classList.add("aviso--visible");
  clearTimeout(temporizador);
  temporizador = setTimeout(() => aviso.classList.remove("aviso--visible"), 2600);
}

// Todo lo que todavía no funciona muestra el mismo aviso.
document.addEventListener("click", (evento) => {
  const pendiente = evento.target.closest("[data-pendiente]");
  if (pendiente) mostrarAviso(`${pendiente.dataset.pendiente}: próximamente`);
});

if (ES_DEMO) {
  document.querySelector("main").insertAdjacentHTML("afterbegin", `<p class="cartel-demo">
    <span><strong>Demostración.</strong> Son ejemplos inventados: no hay personas ni ofertas reales y no se guarda nada.</span>
    <a class="enlace" href="${location.pathname}">Ir a las publicaciones reales</a>
  </p>`);
}

// Notificaciones y mensajes sin leer, en el encabezado y la navegación.
async function actualizarContadores() {
  if (typeof Conexion === "undefined" || !Conexion.cliente || !hayIngreso()) return;
  const pendientes = await Conexion.llamar("pendientes").catch(() => null);
  if (!pendientes) return;
  document.querySelectorAll("[data-contador]").forEach((contador) => {
    const cantidad = pendientes[contador.dataset.contador];
    contador.hidden = !cantidad;
    // Un botón de solo icono se anuncia por su nombre.
    const boton = contador.closest("[aria-label]");
    if (boton) boton.setAttribute("aria-label", cantidad ? `${boton.title} (${cantidad} sin leer)` : boton.title);
    contador.innerHTML = cantidad ? `${cantidad > 99 ? "99+" : cantidad}<span class="solo-lector"> sin leer</span>` : "";
  });
}
actualizarContadores();
setInterval(() => { if (!document.hidden) actualizarContadores(); }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) actualizarContadores(); });
