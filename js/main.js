// Arma la pantalla principal con los datos (data.js) y los componentes (components.js).

mostrar("herramientas", HERRAMIENTAS.map(AccesoHerramienta).join(""));
function mostrarEmprendimientos() {
  const emprendimientos = filtrarEmprendimientos();
  document.getElementById("aclaracion-fotos").hidden = !emprendimientos.some(({ portadaIlustrativa }) => portadaIlustrativa);
  mostrar("emprendimientos", emprendimientos.map((emprendimiento) => {
    const categoria = buscarCategoria(emprendimiento.categoria);
    return TarjetaEmprendimiento({
      nombre: emprendimiento.nombre,
      detalle: emprendimiento.proximaApertura && "Próxima apertura",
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
mostrar("pie", `Gratis y sin comisiones. Iniciativa comunitaria independiente. No es la administración del barrio ni un organismo oficial.${EN_PRUEBA ? " En prueba con un grupo reducido de vecinos." : ""}<br>
  <a class="enlace" href="guia.html">Cómo se usa</a> <a class="enlace" href="contacto.html">Contacto</a> <a class="enlace" href="terminos.html">Términos</a> <a class="enlace" href="privacidad.html">Privacidad</a>`);
mostrar("emprendimientos-icono", Icono("store"));
mostrar("ver-todos-icono", Icono("chevron-right"));

mostrar("comunicados-icono", Icono("megaphone"));
mostrar("ver-comunicados-icono", Icono("chevron-right"));
if (Conexion.cliente) {
  pedirComunicados(2).then((comunicados) => {
    mostrar("comunicados", comunicados.map(Comunicado).join(""));
    document.getElementById("comunicados-inicio").hidden = !comunicados.length;
  }).catch(() => {});

  const ULTIMAS = 4;
  mostrar("ultimo-icono", Icono("clock"));
  mostrar("ver-ultimo-icono", Icono("chevron-right"));
  Conexion.llamar("explorar", {}).then((fichas) => {
    mostrar("lista-ultimo", fichas.slice(0, ULTIMAS).map(ResultadoPublicacion).join("")
      || '<li class="sin-publicaciones"><p>Todavía no hay publicaciones. La primera puede ser la tuya.</p><a class="boton-inicio" href="publicaciones.html#publicar">Publicar</a></li>');
    document.getElementById("ultimo").hidden = false;
  }).catch(() => {});
}
