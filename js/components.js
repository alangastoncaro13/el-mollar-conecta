// Componentes reutilizables. Cada función recibe datos y devuelve HTML.

// Evita que un texto de los datos se interprete como HTML.
function texto(valor) {
  const reemplazos = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(valor).replace(/[&<>"']/g, (caracter) => reemplazos[caracter]);
}

function Icono(nombre) {
  return `<svg class="icono" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[nombre] || ICONOS.info}</svg>`;
}

// Con enlace es un <a>. Sin enlace es un botón que avisa "próximamente".
function Accion({ nombre, enlace, clase, contenido, atributos = "" }) {
  if (enlace) {
    const externo = /^https?:/.test(enlace) ? 'target="_blank" rel="noopener"' : "";
    return `<a class="${clase}" href="${texto(enlace)}" ${externo} ${atributos}>${contenido}</a>`;
  }
  return `<button class="${clase}" type="button" data-pendiente="${texto(nombre)}" ${atributos}>${contenido}</button>`;
}

function BotonIcono({ nombre, icono }) {
  return Accion({
    nombre,
    clase: "boton-icono",
    contenido: Icono(icono),
    atributos: `aria-label="${texto(nombre)} (próximamente)"`,
  });
}

function Encabezado() {
  return `
    <a class="marca" href="./">
      <img src="assets/logo.svg" alt="" width="40" height="40">
      <span>
        <strong class="marca__nombre">El Mollar <span>Conecta</span></strong>
        <span class="marca__lugar">Cerrillos, Salta</span>
      </span>
    </a>
    <div class="encabezado__acciones">
      ${BotonIcono({ nombre: "Notificaciones", icono: "bell" })}
      ${BotonIcono({ nombre: "Perfil", icono: "user" })}
    </div>`;
}

function ItemNavegacion({ nombre, icono, enlace, destacado }, actual) {
  return `<li>${Accion({
    nombre,
    enlace,
    clase: `navegacion__item${destacado ? " navegacion__item--destacado" : ""}`,
    contenido: `
      <span class="navegacion__icono">${Icono(icono)}</span>
      <span>${texto(nombre)}</span>
      ${enlace ? "" : '<span class="navegacion__estado">Pronto</span>'}`,
    atributos: nombre === actual ? 'aria-current="page"' : "",
  })}</li>`;
}

function TarjetaHerramienta({ nombre, icono, color, enlace }) {
  return `<li>${Accion({
    nombre,
    enlace,
    clase: `tarjeta herramienta tono-${color}`,
    contenido: `
      <span class="herramienta__icono">${Icono(icono)}</span>
      <span class="herramienta__texto">
        <span class="herramienta__nombre">${texto(nombre)}</span>
        ${enlace ? "" : '<span class="estado">Próximamente</span>'}
      </span>`,
  })}</li>`;
}

function TarjetaEmprendimiento({ nombre, icono, color, rubros, enlace }) {
  const lista = rubros.length
    ? `<ul class="rubros">${rubros.map((rubro) => `<li>${texto(rubro)}</li>`).join("")}</ul>`
    : "";
  const accion = enlace
    ? Accion({
        nombre,
        enlace,
        clase: "boton boton--principal",
        contenido: `Visitar página ${Icono("arrow-up-right")}`,
        atributos: `aria-label="Visitar la página de ${texto(nombre)} (se abre en otra pestaña)"`,
      })
    : '<span class="boton boton--pendiente">Página próximamente</span>';

  return `
    <li class="tarjeta emprendimiento tono-${color}">
      <div class="emprendimiento__portada">${Icono(icono)}</div>
      <div class="emprendimiento__cuerpo">
        <h3>${texto(nombre)}</h3>
        ${lista}
        ${accion}
      </div>
    </li>`;
}
