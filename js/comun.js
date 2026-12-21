// Lo que comparten todas las páginas: encabezado, navegación y avisos.

function mostrar(id, html) {
  document.getElementById(id).innerHTML = html;
}

mostrar("encabezado", Encabezado());
mostrar("navegacion", NAVEGACION.map((item) => ItemNavegacion(item, document.body.dataset.pagina)).join(""));

// Todo lo que todavía no funciona muestra el mismo aviso.
const aviso = document.getElementById("aviso");
let temporizador;

document.addEventListener("click", (evento) => {
  const pendiente = evento.target.closest("[data-pendiente]");
  if (!pendiente) return;

  aviso.textContent = `${pendiente.dataset.pendiente}: próximamente`;
  aviso.classList.add("aviso--visible");
  clearTimeout(temporizador);
  temporizador = setTimeout(() => aviso.classList.remove("aviso--visible"), 2600);
});
