// Lo que comparten todas las páginas: encabezado, navegación y avisos.

function mostrar(id, html) {
  document.getElementById(id).innerHTML = html;
}

mostrar("encabezado", Encabezado());
mostrar("navegacion", NAVEGACION.map((item) => ItemNavegacion(item, document.body.dataset.pagina)).join(""));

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
