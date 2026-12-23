// Componentes de Clasificados. Reciben datos y devuelven HTML.
// Usan texto() e Icono() de components.js, las piezas de comunidad.js y
// Campo() y BloqueFicha() de componentes-directorio.js.

const MOTIVOS_REPORTE_CLASIFICADO = [
  "Producto ilegal, robado o peligroso",
  "Producto falsificado",
  "Armas, medicamentos o animales",
  "Posible estafa",
  "Actividad comercial abusiva",
  "Publicación repetida o spam",
  "Datos personales a la vista",
  "Otro",
];

function enlaceClasificado({ id }) {
  return `#publicacion/${encodeURIComponent(id)}`;
}

function fechaBreve(fecha) {
  const hoy = ahoraEnSalta().slice(0, 10);
  if (fecha === hoy) return "Hoy";
  if (fecha === sumarDias(hoy, -1)) return "Ayer";
  return new Date(`${fecha}T12:00:00Z`).toLocaleDateString("es-AR", { day: "numeric", month: "short", timeZone: "UTC" });
}

// Las fotos propias son direcciones locales y no se pueden recortar.
function direccionFoto({ src }, ancho, alto) {
  return src.startsWith("https://images.unsplash.com/") ? `${src}?auto=format&fit=crop&q=65&w=${ancho}&h=${alto}` : src;
}

// Sin foto se usa el color y el icono de la categoría.
function SinFoto({ categoria }) {
  const { color, icono } = categoriaClasificado(categoria);
  return `<span class="sin-foto tono-${color}">${Icono(icono)}</span>`;
}

function Miniatura(clasificado) {
  const [principal] = clasificado.fotos;
  return principal
    ? `<img src="${texto(direccionFoto(principal, 480, 480))}" alt="" width="480" height="480" loading="lazy">`
    : SinFoto(clasificado);
}

function tieneCondicion(condicion) {
  return Boolean(condicion) && condicion !== "no-corresponde";
}

function BotonGuardar({ id, titulo, guardado }) {
  return `<button class="guardar" type="button" data-guardar="${texto(id)}" aria-pressed="${guardado}" aria-label="Guardar ${texto(titulo)}">${Icono("heart")}</button>`;
}

function TarjetaClasificado(clasificado) {
  const { titulo, tipo, condicion, zona, publicada, propia } = clasificado;
  const estado = estadoDeClasificado(clasificado);
  return `<li class="clasificado">
    <div class="clasificado__foto">
      ${Miniatura(clasificado)}
      ${Estado(TIPOS_CLASIFICADO[tipo])}
      ${estado === "activo" ? "" : `<span class="clasificado__estado">${ESTADOS_CLASIFICADO[estado].nombre}</span>`}
    </div>
    <div class="clasificado__datos">
      <p class="clasificado__precio">${precioLegible(clasificado)}</p>
      <h3><a href="${enlaceClasificado(clasificado)}">${texto(titulo)}</a></h3>
      ${tieneCondicion(condicion) ? `<p>${CONDICIONES_PRODUCTO[condicion]}</p>` : ""}
      <p>${texto(zona)}</p>
      <p class="clasificado__pie"><span>${fechaBreve(publicada)}</span><span class="viaje__demo">${propia ? "Tu prueba" : "Ejemplo"}</span></p>
    </div>
    ${BotonGuardar(clasificado)}
  </li>`;
}

// accion: HTML opcional con un botón o enlace.
function SinClasificados(mensaje, accion = "") {
  return `<li class="sin-resultados"><p>${mensaje}</p>${accion}</li>`;
}

// Fila de "Mis clasificados".
function FilaPropia(clasificado) {
  return `<li class="propia">
    <div class="propia__foto">${Miniatura(clasificado)}</div>
    <div class="propia__datos">
      ${Estado(ESTADOS_CLASIFICADO[estadoDeClasificado(clasificado)])}
      <h2>${texto(clasificado.titulo)}</h2>
      <p>${TIPOS_CLASIFICADO[clasificado.tipo].nombre} · ${precioLegible(clasificado)} · ${fechaBreve(clasificado.publicada)}</p>
    </div>
    <div class="propia__acciones">
      <a class="boton" href="${enlaceClasificado(clasificado)}">Administrar<span class="solo-lector"> ${texto(clasificado.titulo)}</span></a>
      <a class="boton boton--secundario" href="#editar/${encodeURIComponent(clasificado.id)}">Editar<span class="solo-lector"> ${texto(clasificado.titulo)}</span></a>
    </div>
  </li>`;
}

// Detalle

function CreditoFoto({ pagina, autor }) {
  return pagina
    ? `Foto ilustrativa: <a href="${texto(pagina)}" target="_blank" rel="noopener">${texto(autor)}, Unsplash</a>`
    : "Tu foto, solo visible en esta pestaña";
}

function Galeria(clasificado) {
  const { fotos, titulo } = clasificado;
  if (!fotos.length) return `<div class="galeria"><div class="galeria__principal">${SinFoto(clasificado)}</div></div>`;
  return `<div class="galeria">
    <figure class="galeria__principal">
      <img id="foto-principal" src="${texto(direccionFoto(fotos[0], 1000, 1000))}" alt="Foto 1 de ${fotos.length}: ${texto(titulo)}">
      <figcaption id="credito-foto">${CreditoFoto(fotos[0])}</figcaption>
    </figure>
    ${fotos.length > 1 ? `<div class="galeria__miniaturas" role="group" aria-label="Fotografías">${fotos.map((foto, i) => `
      <button type="button" data-foto="${i}" aria-pressed="${i === 0}" aria-label="Ver foto ${i + 1}"><img src="${texto(direccionFoto(foto, 160, 160))}" alt=""></button>`).join("")}</div>` : ""}
  </div>`;
}

function Caracteristicas({ categoria, condicion, detalles }) {
  const filas = [["Categoría", categoriaClasificado(categoria).nombre]];
  if (tieneCondicion(condicion)) filas.push(["Estado del producto", CONDICIONES_PRODUCTO[condicion]]);
  (categoriaClasificado(categoria).campos || [])
    .filter((campo) => detalles[campo])
    .forEach((campo) => filas.push([CAMPOS_CLASIFICADO[campo].etiqueta, detalles[campo]]));
  return `<dl class="caracteristicas">${filas.map(([nombre, valor]) => `<div><dt>${nombre}</dt><dd>${texto(valor)}</dd></div>`).join("")}</dl>`;
}

// El mensaje se podrá enviar cuando haya cuentas. Hoy no se simula el envío.
function Contactar({ nombre }) {
  return `<details class="contactar">
    <summary class="boton boton--grande">${Icono("message-circle")}Contactar</summary>
    <div class="contactar__contenido">
      <p class="nota">${Icono("lock")}<span><strong>Todavía no está habilitado.</strong> Más adelante, tu consulta le va a llegar a ${texto(nombre)} en privado, sin mostrar el teléfono de nadie.</span></p>
      ${Campo({ id: "mensaje-contacto", etiqueta: "Tu consulta", control: '<textarea id="mensaje-contacto" rows="2" disabled placeholder="Hola, ¿sigue disponible?"></textarea>' })}
      <button class="boton" type="button" disabled>Envío todavía no habilitado</button>
    </div>
  </details>`;
}

function AyudaTraslado({ categoria, tipo }) {
  const envios = buscarEmprendimiento("envios-el-mollar");
  if (!envios || tipo === "busco" || categoriaClasificado(categoria).esInmueble) return "";
  return `<a class="acceso-condiciones" href="emprendimientos.html?categoria=${encodeURIComponent(envios.categoria)}">
    ${Icono("truck")}
    <span><strong>¿Necesitás ayuda con el traslado?</strong>${texto(envios.nombre)}${envios.proximaApertura ? " (próxima apertura)" : ""}. Es un servicio comercial opcional, independiente de esta operación.</span>
    ${Icono("chevron-right")}
  </a>`;
}

// Acciones de quien publicó. Las que cambian el estado dependen del actual.
function Administrar(clasificado) {
  const { tipo, precio, moneda, id } = clasificado;
  const estado = estadoDeClasificado(clasificado);
  const reglas = TIPOS_CLASIFICADO[tipo];
  const cerrada = ["vendido", "resuelto"].includes(estado);
  const botones = [];
  if (estado === "activo") botones.push(BotonFlujo("reservado", "Marcar como reservado", { secundario: true }));
  if (estado === "reservado") botones.push(BotonFlujo("activo", "Quitar la reserva", { secundario: true }));
  if (estado === "vencido") botones.push(BotonFlujo("activo", `Renovar por ${LIMITES_CLASIFICADOS.vigencia} días`));
  if (estado === "pausado" || cerrada) botones.push(BotonFlujo("activo", "Volver a activar"));
  if (["activo", "reservado"].includes(estado)) botones.push(BotonFlujo("pausado", "Pausar", { secundario: true }));
  if (!cerrada) botones.push(BotonFlujo(reglas.cierre, reglas.cerrar, { secundario: true }));

  return `<section class="administrar" aria-labelledby="titulo-administrar">
    <div class="administrar__titulo">
      <h2 id="titulo-administrar">Administrar</h2>
      ${Estado(ESTADOS_CLASIFICADO[estado])}
    </div>
    ${esVisible(clasificado) ? "" : '<p class="campo__ayuda">No aparece en el listado.</p>'}
    <div class="botones-viaje">
      <a class="boton" href="#editar/${encodeURIComponent(id)}">${Icono("pencil")}Editar datos y fotos</a>
      ${botones.join("")}
    </div>
    ${reglas.precio === "no" ? "" : `<form class="precio-rapido" data-precio-rapido>
      ${CampoImporte({ id: "precio-rapido", nombre: "precio", etiqueta: tipo === "busco" ? "Presupuesto máximo" : "Precio", precio, moneda, obligatorio: true })}
      <button class="boton boton--secundario" type="submit">Actualizar precio</button>
    </form>`}
    <details class="eliminar">
      <summary>${Icono("trash-2")}Eliminar</summary>
      <p>Se borra la publicación con sus fotos. No se puede deshacer.</p>
      ${BotonFlujo("eliminar", "Sí, eliminar")}
    </details>
  </section>`;
}

function DetalleClasificado(clasificado) {
  const { titulo, tipo, nombre, publicada, descripcion, aCambio, zona, entregas, negociable, propia, enAyuda } = clasificado;
  const reglas = TIPOS_CLASIFICADO[tipo];
  const estado = estadoDeClasificado(clasificado);
  return `
    <div class="detalle-clasificado">
      ${Galeria(clasificado)}
      <article class="detalle-clasificado__datos">
        <div class="viaje__encabezado">${EtiquetaDemo({ propia })}${BotonGuardar(clasificado)}</div>
        <p class="detalle-clasificado__estados">${Estado(reglas)}${estado === "activo" ? "" : Estado(ESTADOS_CLASIFICADO[estado])}</p>
        <h1>${texto(titulo)}</h1>
        <p class="detalle-clasificado__precio">${precioLegible(clasificado)}${negociable ? " <span>Negociable</span>" : ""}</p>
        <ul class="viaje__datos">
          ${Dato("user", propia ? reglas.vos : `${reglas.vecino} <strong>${texto(nombre)}</strong>`)}
          ${Dato("calendar", publicadaLegible(publicada))}
          ${Dato("map-pin", `${texto(zona)} <span class="campo__ayuda">(aproximada)</span>`)}
          ${Dato("arrow-left-right", aCambio && `A cambio de: ${texto(aCambio)}`)}
          ${Dato("package", entregas.map((entrega) => ENTREGAS[entrega]).join(" · "))}
          ${Dato("handshake", enAyuda && "También como donación en Ayuda vecinal, sin duplicarla (próximamente)")}
        </ul>
        ${propia ? Administrar(clasificado) : ""}
        ${!propia && esVisible(clasificado) ? Contactar(clasificado) : ""}
        <button class="boton boton--secundario" type="button" data-compartir>${Icono("share-2")}Compartir</button>
      </article>
    </div>
    <div class="detalle-clasificado__resto">
      ${BloqueFicha("Descripción", `<p class="ayuda__descripcion">${texto(descripcion)}</p>`)}
      ${BloqueFicha("Características", Caracteristicas(clasificado))}
      ${AyudaTraslado(clasificado)}
      <a class="acceso-condiciones" href="#condiciones">
        ${Icono("shield")}
        <span><strong>Mirá el producto antes de pagar</strong>El Mollar Conecta no cobra, no interviene ni garantiza las operaciones. Ver consejos para evitar estafas.</span>
        ${Icono("chevron-right")}
      </a>
      ${propia ? "" : Reporte(MOTIVOS_REPORTE_CLASIFICADO)}
    </div>`;
}
