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

const ESTADO_PENDIENTE = '<span class="estado">Pronto</span>';

// Se completa con lo que hay sin leer (js/comun.js).
function Contador(clave) {
  return clave ? `<span class="contador" data-contador="${clave}" hidden></span>` : "";
}

function BotonIcono({ nombre, icono, enlace, destacado, contador, actual }) {
  return Accion({
    nombre,
    enlace,
    clase: `boton-icono${destacado ? " boton-icono--destacado" : ""}`,
    contenido: `${Icono(icono)}${Contador(contador)}`,
    atributos: `title="${texto(nombre)}" aria-label="${texto(nombre)}${enlace ? "" : " (próximamente)"}"${actual ? ' aria-current="page"' : ""}`,
  });
}

function Encabezado() {
  return `
    <a class="marca" href="./">
      <img src="assets/logo.svg" alt="" width="64" height="32">
      <span class="marca__nombre">El Mollar <span>Conecta</span></span>
    </a>
    <p class="ubicacion">${Icono("map-pin")}<span>El Mollar, Cerrillos<br>Salta, Argentina</span></p>
    <div class="encabezado__acciones">
      ${BotonIcono({ nombre: "Notificaciones", icono: "bell", enlace: "notificaciones.html", contador: "notificaciones" })}
      ${BotonIcono({ nombre: hayIngreso() ? "Mi perfil" : "Ingresar", icono: "user", enlace: "perfil.html", destacado: true, actual: document.body.dataset.pagina === "Perfil" })}
    </div>`;
}

function ItemNavegacion({ nombre, icono, enlace, destacado, contador }, actual) {
  return `<li>${Accion({
    nombre,
    enlace,
    clase: `navegacion__item${destacado ? " navegacion__item--destacado" : ""}`,
    contenido: `
      <span class="navegacion__icono">${Icono(icono)}${Contador(contador)}</span>
      <span>${texto(nombre)}</span>
      ${enlace ? "" : ESTADO_PENDIENTE}`,
    atributos: nombre === actual ? 'aria-current="page"' : "",
  })}</li>`;
}

function TarjetaHerramienta({ nombre, detalle, icono, color, enlace }) {
  return `<li>${Accion({
    nombre,
    enlace,
    clase: `herramienta tono-${color}`,
    contenido: `
      <span class="herramienta__icono">${Icono(icono)}</span>
      <span class="herramienta__texto">
        <span class="herramienta__nombre">${texto(nombre)}</span>
        <span class="herramienta__detalle">${texto(detalle)}</span>
      </span>
      ${enlace ? Icono("chevron-right") : ESTADO_PENDIENTE}`,
  })}</li>`;
}

function TarjetaEmprendimiento({ nombre, detalle, icono, color, foto, enlace }) {
  const imagen = foto
    ? `<img class="emprendimiento__foto" src="${texto(foto)}" alt="" loading="lazy">`
    : "";

  return `<li>${Accion({
    nombre,
    enlace,
    clase: `emprendimiento tono-${color}${foto ? " emprendimiento--con-foto" : ""}`,
    contenido: `
      ${imagen}
      <span class="emprendimiento__icono">${Icono(icono)}</span>
      <span class="emprendimiento__texto">
        <span class="emprendimiento__nombre">${texto(nombre)}</span>
        <span class="emprendimiento__detalle">${texto(detalle)}</span>
      </span>
      ${enlace ? `<span class="emprendimiento__flecha">${Icono("chevron-right")}</span>` : ESTADO_PENDIENTE}`,
  })}</li>`;
}
