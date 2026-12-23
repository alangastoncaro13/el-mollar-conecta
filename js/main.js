// Arma la pantalla principal con los datos (data.js) y los componentes (components.js).

mostrar("herramientas", HERRAMIENTAS.map(TarjetaHerramienta).join(""));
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
mostrar("buscador-icono", Icono("search"));
mostrar("herramientas-icono", Icono("users"));
mostrar("emprendimientos-icono", Icono("store"));
mostrar("ver-todos-icono", Icono("chevron-right"));
