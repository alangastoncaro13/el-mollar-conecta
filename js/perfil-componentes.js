// Componentes de Mi perfil. Reciben datos y devuelven HTML.

const ROLES = { usuario: "Vecino", moderador: "Moderación", administrador: "Administración" };
const DOCUMENTOS = {
  terminos: { nombre: "Términos y condiciones", enlace: "terminos.html" },
  privacidad: { nombre: "Política de privacidad", enlace: "privacidad.html" },
};

// demo: la herramienta existe, pero todavía no guarda datos en la cuenta.
// pendiente: todavía no existe; "explica" dice qué va a mostrar.
const PANEL_PERFIL = [
  {
    titulo: "Lo que hago en el barrio",
    accesos: [
      { id: "publicaciones", nombre: "Mis publicaciones", icono: "list-checks", pendiente: true, explica: "Acá vas a ver juntos tus viajes, pedidos de ayuda, clasificados y actividades." },
      { nombre: "Mis viajes", icono: "car-front", enlace: "viajes.html", demo: true },
      { nombre: "Mis colaboraciones", icono: "handshake", enlace: "ayuda.html", demo: true },
      { nombre: "Mis clasificados", icono: "tag", enlace: "clasificados.html#mis-clasificados", demo: true },
      { nombre: "Mis actividades", icono: "calendar", enlace: "actividades.html#mis-actividades", demo: true },
      { nombre: "Mis favoritos", icono: "heart", enlace: "clasificados.html#guardados", demo: true },
      { id: "emprendimientos", nombre: "Mis emprendimientos", icono: "store", pendiente: true, explica: "Acá vas a poder administrar la ficha de tu emprendimiento cuando la administración la apruebe." },
    ],
  },
  {
    titulo: "Mi cuenta",
    accesos: [
      { id: "notificaciones", nombre: "Notificaciones", icono: "bell", pendiente: true, explica: "Acá te vamos a avisar cuando alguien responda a tus publicaciones." },
      { nombre: "Configuración", icono: "settings", enlace: "#editar" },
      { nombre: "Privacidad y seguridad", icono: "shield", enlace: "#privacidad" },
    ],
  },
];

function buscarPendiente(id) {
  return PANEL_PERFIL.flatMap(({ accesos }) => accesos).find((acceso) => acceso.pendiente && acceso.id === id);
}

function FotoPerfil({ direccionFoto: foto, nombre_visible: nombre }) {
  return foto
    ? `<img class="foto-perfil" src="${texto(foto)}" alt="Foto de ${texto(nombre)}" width="96" height="96">`
    : `<span class="foto-perfil foto-perfil--vacia" aria-hidden="true">${texto(nombre.charAt(0).toUpperCase())}</span>`;
}

function nombreCompleto({ nombre_visible: nombre, inicial_apellido: inicial }) {
  return `${texto(nombre)}${inicial ? ` ${texto(inicial)}.` : ""}`;
}

function incorporacion(fecha) {
  return `Se sumó en ${new Date(fecha).toLocaleDateString("es-AR", { month: "long", year: "numeric", timeZone: fecha.length > 10 ? "America/Argentina/Salta" : "UTC" })}`;
}

function DatosPerfil({ zona, creado_en: creado }) {
  return `<ul class="viaje__datos">
    ${Dato("map-pin", zona && texto(zona))}
    ${Dato("calendar", creado && incorporacion(creado))}
  </ul>`;
}

// Tres cosas distintas. Confirmar el correo no es verificar la residencia.
function Identificacion({ residencia_verificada_en: verificada }, correoConfirmado) {
  return `<ul class="identificacion">
    <li class="identificacion--si">${Icono("check")}<span>Cuenta registrada</span></li>
    <li${correoConfirmado ? ' class="identificacion--si"' : ""}>${Icono(correoConfirmado ? "check" : "clock")}<span>${correoConfirmado ? "Correo confirmado" : "Correo sin confirmar"}</span></li>
    <li${verificada ? ' class="identificacion--si"' : ""}>${Icono(verificada ? "check" : "info")}<span>${verificada
      ? "Vecino verificado"
      : "Residencia sin verificar: todavía no hay un procedimiento para hacerlo"}</span></li>
  </ul>`;
}

function TarjetaPerfil(perfil, correoConfirmado) {
  return `<article class="viaje viaje--detalle tarjeta-perfil">
    <div class="tarjeta-perfil__encabezado">
      ${FotoPerfil(perfil)}
      <div>
        <h2>${nombreCompleto(perfil)}</h2>
        ${perfil.rol.rol === "usuario" ? "" : Estado({ nombre: ROLES[perfil.rol.rol], tono: "oliva" })}
        ${DatosPerfil(perfil)}
      </div>
    </div>
    ${perfil.presentacion ? `<p class="viaje__observaciones">${texto(perfil.presentacion)}</p>` : ""}
    ${Identificacion(perfil, correoConfirmado)}
    <a class="boton boton--secundario" href="#editar">${Icono("pencil")}Editar mis datos</a>
  </article>`;
}

function AccesoPanel({ id, nombre, icono, enlace, demo, pendiente }) {
  const etiqueta = pendiente ? "Pendiente" : (demo ? "Demostración" : "");
  return `<li><a href="${pendiente ? `#seccion/${id}` : enlace}">
    ${Icono(icono)}<span>${nombre}</span>
    ${etiqueta ? `<span class="estado">${etiqueta}</span>` : ""}
    ${Icono("chevron-right")}
  </a></li>`;
}

function Panel() {
  return PANEL_PERFIL.map(({ titulo, accesos }) => `<section class="panel">
    <h2>${titulo}</h2>
    <ul>${accesos.map(AccesoPanel).join("")}</ul>
  </section>`).join("") + '<p class="campo__ayuda">Demostración: podés probar la herramienta, pero lo que hagas todavía no se guarda en tu cuenta.</p>';
}

function SeccionPendiente({ nombre, icono, explica }) {
  return `<div class="sin-resultados">
    <span class="cuenta__icono">${Icono(icono)}</span>
    <h1>${nombre}</h1>
    <p><strong>Pendiente.</strong> ${explica} Todavía no está conectado a la base de datos.</p>
  </div>`;
}

function CamposPerfil({ nombre_visible: visible, zona, presentacion, privados }) {
  return `
    ${Campo({ id: "perfil-visible", etiqueta: "Nombre visible", ayuda: "Así te ven los vecinos.", control: `<input id="perfil-visible" name="nombre_visible" autocomplete="nickname" required minlength="2" maxlength="40" data-publico aria-describedby="perfil-visible-ayuda" value="${texto(visible)}">` })}
    ${CampoZona("perfil-zona", zona)}
    ${Campo({ id: "perfil-presentacion", etiqueta: "Presentación", opcional: true, ayuda: "Hasta 300 caracteres. No escribas teléfonos, correos ni domicilios.", control: `<textarea id="perfil-presentacion" name="presentacion" rows="3" maxlength="300" data-publico aria-describedby="perfil-presentacion-ayuda">${texto(presentacion || "")}</textarea>` })}
    <fieldset class="solo-vos">
      <legend>${Icono("lock")}Solo lo ves vos</legend>
      ${CamposNombre("perfil", privados)}
      ${Campo({ id: "perfil-telefono", etiqueta: "Teléfono", opcional: true, control: `<input id="perfil-telefono" name="telefono" type="tel" autocomplete="tel" maxlength="24" pattern="\\+?[0-9 \\(\\)\\-]{6,24}" title="Solo números, espacios, paréntesis y guiones" value="${texto(privados.telefono || "")}">` })}
      <p class="campo__ayuda">Del apellido se muestra, si querés, solo la inicial.</p>
    </fieldset>`;
}

function CamposPrivacidad(preferencias) {
  const casilla = (campo, etiqueta) => `<label class="casilla"><input type="checkbox" name="${campo}"${preferencias[campo] ? " checked" : ""}><span>${etiqueta}</span></label>`;
  return `
    <fieldset>
      <legend>¿Quién ve el detalle de tu perfil?</legend>
      ${Opcion({ nombre: "perfil_para", valor: "cuentas", etiqueta: "Solo vecinos con cuenta", elegida: preferencias.perfil_para === "cuentas" })}
      ${Opcion({ nombre: "perfil_para", valor: "todos", etiqueta: "Cualquier persona", elegida: preferencias.perfil_para === "todos" })}
    </fieldset>
    <fieldset>
      <legend>¿Qué se muestra?</legend>
      ${casilla("mostrar_inicial", "Inicial del apellido")}
      ${casilla("mostrar_foto", "Foto")}
      ${casilla("mostrar_zona", "Barrio o zona")}
      ${casilla("mostrar_presentacion", "Presentación")}
      ${casilla("mostrar_incorporacion", "Fecha en que te sumaste")}
    </fieldset>
    <p class="campo__ayuda">El nombre visible se muestra siempre. Tu correo, teléfono y apellido completo no se muestran nunca.</p>`;
}

function VistaDeOtros(titulo, perfil) {
  return `<div class="parte">
    <h3>${titulo}</h3>
    <div class="tarjeta-perfil__encabezado">
      ${FotoPerfil(perfil)}
      <div><p><strong>${nombreCompleto(perfil)}</strong></p>${DatosPerfil(perfil)}</div>
    </div>
    ${perfil.presentacion ? `<p class="viaje__observaciones">${texto(perfil.presentacion)}</p>` : ""}
  </div>`;
}

function Aceptacion({ documento, version, aceptado_en: fecha }) {
  const { nombre, enlace } = DOCUMENTOS[documento];
  const dia = new Date(fecha).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Argentina/Salta" });
  return `<li><a class="enlace" href="${enlace}">${nombre}</a>, versión ${texto(version)}. Aceptado el ${dia}.</li>`;
}

function DocumentosNuevos() {
  return `<section class="aviso-cuenta">
    <h2>Cambiaron nuestras condiciones</h2>
    <p>Leé los <a class="enlace" href="terminos.html">términos</a> y la <a class="enlace" href="privacidad.html">política de privacidad</a> antes de seguir.</p>
    <button class="boton" type="button" id="aceptar-documentos">Acepto la versión nueva</button>
    <p class="error-formulario" role="alert" hidden></p>
  </section>`;
}
