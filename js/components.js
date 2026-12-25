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

function BotonIcono({ nombre, icono, enlace, contador }) {
  return Accion({
    nombre,
    enlace,
    clase: "boton-icono",
    contenido: `${Icono(icono)}${Contador(contador)}`,
    atributos: `title="${texto(nombre)}" aria-label="${texto(nombre)}"${document.body.dataset.pagina === nombre ? ' aria-current="page"' : ""}`,
  });
}

function Encabezado() {
  return `
    <a class="marca" href="./">
      <img src="assets/logo.svg" alt="" width="118" height="88">
      <span class="marca__nombre">El Mollar <span>Conecta</span><span class="marca__lugar">Cerrillos · Salta</span></span>
    </a>
    <div class="encabezado__acciones">${NAVEGACION.filter(({ lateral }) => lateral).map(BotonIcono).join("")}</div>`;
}

function ItemNavegacion({ nombre, icono, enlace, contador, lateral }) {
  return `<li${lateral ? ' class="navegacion__lateral"' : ""}>${Accion({
    nombre,
    enlace,
    clase: "navegacion__item",
    contenido: `
      <span class="navegacion__icono">${Icono(icono)}${Contador(contador)}</span>
      <span>${nombre === "Perfil" && !hayIngreso() ? "Ingresar" : texto(nombre)}</span>
      ${enlace ? "" : ESTADO_PENDIENTE}`,
    atributos: nombre === document.body.dataset.pagina ? 'aria-current="page"' : "",
  })}</li>`;
}

// Las herramientas del inicio: solo icono y nombre.
function AccesoHerramienta({ nombre, icono, enlace }) {
  return `<li>${Accion({
    nombre,
    enlace,
    clase: "acceso",
    contenido: `<span class="acceso__icono">${Icono(icono)}</span><span>${texto(nombre)}</span>${enlace ? "" : ESTADO_PENDIENTE}`,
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

// Sin foto usa el color y el icono de la categoría.
function TarjetaEmprendimiento({ nombre, detalle, icono, color, foto, enlace }) {
  return `<li>${Accion({
    nombre,
    enlace,
    clase: "emprendimiento",
    contenido: `
      ${foto
        ? `<img class="emprendimiento__foto" src="${texto(foto)}" alt="" loading="lazy">`
        : `<span class="emprendimiento__foto tono-${color}">${Icono(icono)}</span>`}
      <span class="emprendimiento__pie">
        <span>
          <span class="emprendimiento__nombre">${texto(nombre)}</span>
          ${detalle ? `<span class="emprendimiento__detalle">${texto(detalle)}</span>` : ""}
        </span>
        <span class="emprendimiento__flecha">${Icono("chevron-right")}</span>
      </span>`,
  })}</li>`;
}
