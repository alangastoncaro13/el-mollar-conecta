// Componentes del directorio: filtros, tarjetas, ficha y campos del formulario.
// Usan texto() e Icono() de components.js. La ficha usa además coordinacion.js.

const CONTACTOS = {
  whatsapp: { nombre: "WhatsApp", icono: "message-circle", enlace: (valor) => `https://wa.me/${valor.replace(/\D/g, "")}` },
  telefono: { nombre: "Teléfono", icono: "phone", enlace: (valor) => `tel:${valor.replace(/[^\d+]/g, "")}` },
  correo: { nombre: "Correo", icono: "mail", enlace: (valor) => `mailto:${valor}` },
  instagram: { nombre: "Instagram", icono: "globe", enlace: (valor) => `https://www.instagram.com/${valor.replace(/^@/, "")}/` },
};

function OpcionesCategoria(primera) {
  return `<option value="">${primera}</option>${CATEGORIAS.filter(({ activa = true }) => activa).map(({ id, nombre }) => `<option value="${texto(id)}">${texto(nombre)}</option>`).join("")}`;
}

function BotonVista(vista, etiqueta, icono) {
  return `<button type="button" data-vista="${vista}" aria-label="${etiqueta}" title="${etiqueta}">${Icono(icono)}</button>`;
}

// Imagen de portada. Sin imagen usa el color y el icono de la categoría.
function Portada(emprendimiento) {
  const categoria = buscarCategoria(emprendimiento.categoria);
  const { portada, portadaIlustrativa, logo, horarios, proximaApertura } = emprendimiento;
  return `
    <div class="portada tono-${categoria.color}">
      ${portada ? `<img class="portada__foto" src="${texto(portada)}" alt="" loading="lazy">` : ""}
      ${portada && portadaIlustrativa ? '<span class="portada__aclaracion">Imagen ilustrativa</span>' : ""}
      ${logo ? `<img class="portada__logo" src="${texto(logo)}" alt="">` : ""}
      ${portada || logo ? "" : `<span class="portada__icono">${Icono(emprendimiento.icono || categoria.icono)}</span>`}
      ${proximaApertura || horarios ? `<span class="portada__dato">${proximaApertura ? "Próxima apertura" : texto(horarios)}</span>` : ""}
    </div>`;
}

function BotonWeb({ nombre, web }, clase = "") {
  if (!web) return "";
  return `<a class="boton ${clase}" href="${texto(web)}" target="_blank" rel="noopener">
    Visitar página<span class="solo-lector"> de ${texto(nombre)} (se abre en otra pestaña)</span>${Icono("external-link")}
  </a>`;
}

function TarjetaDirectorio(emprendimiento) {
  const { nombre, categoria, resumen, zona } = emprendimiento;
  return `<li class="tarjeta">
    ${Portada(emprendimiento)}
    <div class="tarjeta__contenido">
      <p class="tarjeta__categoria">${texto(buscarCategoria(categoria).nombre)}</p>
      <h2 class="tarjeta__nombre">${texto(nombre)}</h2>
      <p class="tarjeta__resumen">${texto(resumen)}</p>
      ${zona ? `<p class="tarjeta__zona">${Icono("map-pin")}<span>${texto(zona)}</span></p>` : ""}
      <div class="acciones">
        ${BotonWeb(emprendimiento)}
        <a class="boton boton--secundario" href="${enlaceFicha(emprendimiento)}">Ver ficha<span class="solo-lector"> de ${texto(nombre)}</span></a>
      </div>
    </div>
  </li>`;
}

function SinResultados() {
  return `<li class="sin-resultados">
    <h2>No encontramos emprendimientos</h2>
    <p>Probá con otra palabra o categoría. También podés ver el directorio completo.</p>
    <button class="boton boton--secundario" type="button" data-limpiar>Ver todos</button>
  </li>`;
}

function BloqueFicha(titulo, contenido) {
  return contenido ? `<section class="ficha__bloque"><h2>${titulo}</h2>${contenido}</section>` : "";
}

function Contacto({ tipo, valor }) {
  const contacto = CONTACTOS[tipo];
  if (!contacto) return "";
  return `<li><a class="contacto" href="${texto(contacto.enlace(valor))}">
    ${Icono(contacto.icono)}<span>${contacto.nombre}: ${texto(valor)}</span>
  </a></li>`;
}

// Cada bloque aparece solo si el emprendimiento tiene ese dato.
function Ficha(emprendimiento) {
  const { id, nombre, categoria, resumen, descripcion, modalidad, ofrece = [], horarios, zona, contactos = [], proximaApertura, recibeConsultas } = emprendimiento;
  return `
    <article class="ficha">
      ${Portada(emprendimiento)}
      <div class="ficha__contenido">
        <p class="tarjeta__categoria">${texto(buscarCategoria(categoria).nombre)}</p>
        <h1>${texto(nombre)}</h1>
        <p class="ficha__resumen">${texto(resumen)}</p>
        ${BotonWeb(emprendimiento, "boton--grande")}
        ${proximaApertura ? `<p class="nota">${Icono("clock")}<span>Próxima apertura: su página propia todavía está en preparación.</span></p>` : ""}
        ${BloqueFicha("Sobre el emprendimiento", descripcion && `<p>${texto(descripcion)}</p>`)}
        ${BloqueFicha(proximaApertura ? "Servicios previstos" : "Productos y servicios", ofrece.length && `<ul class="ofrece">${ofrece.map((item) => `<li>${Icono("check")}${texto(item)}</li>`).join("")}</ul>`)}
        ${BloqueFicha("Modalidad", modalidad && `<p>${texto(modalidad)}</p>`)}
        ${BloqueFicha("Horarios", horarios && `<p>${texto(horarios)}</p>`)}
        ${BloqueFicha("Zona de atención", zona && `<p>${texto(zona)}</p>`)}
        ${BloqueFicha("Actividades", `<a class="contacto" href="actividades.html?emprendimiento=${encodeURIComponent(id)}">${Icono("calendar")}<span>Talleres, clases y encuentros</span></a>`)}
        ${BloqueFicha("Contacto", contactos.length && `<ul class="contactos">${contactos.map(Contacto).join("")}</ul>`)}
        ${recibeConsultas ? Escribir({ id: "consulta", etiqueta: "Hacer una consulta", principal: true, destino: { emprendimiento: id }, ayuda: `Le llega en privado a quien administra ${texto(nombre)}. El Mollar Conecta no interviene ni cobra.` }) : ""}
        ${BotonCompartir()}
        ${Reporte({ emprendimiento: id }, [["emprendimiento", "Este emprendimiento"]])}
      </div>
    </article>`;
}

// control: el HTML del input, select o textarea, con el mismo id.
function Campo({ id, etiqueta, ayuda, opcional, control }) {
  return `<div class="campo">
    <label for="${id}">${etiqueta}${opcional ? ' <span class="campo__opcional">(opcional)</span>' : ""}</label>
    ${ayuda ? `<p class="campo__ayuda" id="${id}-ayuda">${ayuda}</p>` : ""}
    ${control}
  </div>`;
}

function Casilla({ nombre, valor = "si", etiqueta, requerida }) {
  return `<label class="casilla">
    <input type="checkbox" name="${nombre}" value="${valor}"${requerida ? " required" : ""}>
    <span>${etiqueta}</span>
  </label>`;
}
