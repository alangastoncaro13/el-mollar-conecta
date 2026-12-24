// Arma la pantalla principal con los datos (data.js) y los componentes (components.js).

mostrar("herramientas", HERRAMIENTAS.map(TarjetaHerramienta).join(""));
function mostrarEmprendimientos() {
  mostrar("emprendimientos", filtrarEmprendimientos().map((emprendimiento) => {
    const categoria = buscarCategoria(emprendimiento.categoria);
    return TarjetaEmprendimiento({
      nombre: emprendimiento.nombre,
      detalle: emprendimiento.lema || emprendimiento.resumen,
      icono: emprendimiento.icono || categoria.icono,
      color: categoria.color,
      foto: emprendimiento.portada,
      enlace: emprendimiento.web || enlaceFicha(emprendimiento),
    });
  }).join(""));
}
// Primero el respaldo, para no esperar; después lo que diga la base.
mostrarEmprendimientos();
Directorio.cargar().then(mostrarEmprendimientos);
mostrar("buscador-icono", Icono("search"));
document.getElementById("buscador-inicio").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const busqueda = new FormData(evento.target).get("buscar").trim();
  location.href = `explorar.html${busqueda ? `?buscar=${encodeURIComponent(busqueda)}` : ""}`;
});
mostrar("instalar-icono", Icono("smartphone"));
mostrar("ver-instalar-icono", Icono("chevron-right"));
mostrar("pie", `${EN_PRUEBA ? "En prueba con un grupo reducido de vecinos." : ""} <a class="enlace" href="terminos.html">Términos</a> <a class="enlace" href="privacidad.html">Privacidad</a>`);
mostrar("herramientas-icono", Icono("users"));
mostrar("emprendimientos-icono", Icono("store"));
mostrar("ver-todos-icono", Icono("chevron-right"));

mostrar("comunicados-icono", Icono("megaphone"));
mostrar("ver-comunicados-icono", Icono("chevron-right"));
if (Conexion.cliente) {
  pedirComunicados(2).then((comunicados) => {
    mostrar("comunicados", comunicados.map(Comunicado).join(""));
    document.getElementById("comunicados-inicio").hidden = !comunicados.length;
  }).catch(() => {});
}
