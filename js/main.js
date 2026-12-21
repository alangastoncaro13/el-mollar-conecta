// Arma la pantalla principal con los datos (data.js) y los componentes (components.js).

function mostrar(id, html) {
  document.getElementById(id).innerHTML = html;
}

mostrar("encabezado", Encabezado());
mostrar("navegacion", NAVEGACION.map((item) => ItemNavegacion(item, "Inicio")).join(""));
mostrar("herramientas", HERRAMIENTAS.map(TarjetaHerramienta).join(""));
mostrar("emprendimientos", EMPRENDIMIENTOS.map(TarjetaEmprendimiento).join(""));
mostrar("buscador-icono", Icono("search"));
mostrar("emprendimientos-icono", Icono("leaf"));
mostrar("ver-todos-icono", Icono("chevron-right"));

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
