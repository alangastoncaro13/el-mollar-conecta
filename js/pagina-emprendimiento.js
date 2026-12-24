// Ficha de un emprendimiento: emprendimiento.html?id=...

mostrar("volver-icono", Icono("arrow-left"));

Directorio.cargar().then(() => {
  const emprendimiento = buscarEmprendimiento(new URLSearchParams(location.search).get("id"));
  if (emprendimiento) {
    document.title = `${emprendimiento.nombre} | El Mollar Conecta`;
    mostrar("ficha", Ficha(emprendimiento));
  } else {
    mostrar("ficha", `<div class="sin-resultados"><h1>No encontramos este emprendimiento</h1>
      <p>Puede que el enlace esté incompleto o que ya no esté publicado.</p></div>`);
  }
});
