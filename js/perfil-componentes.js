// Componentes de Mi perfil. Reciben datos y devuelven HTML.

const ROLES = { usuario: "Vecino", moderador: "Moderación", administrador: "Administración" };
const DOCUMENTOS = {
  terminos: { nombre: "Términos y condiciones", enlace: "terminos.html" },
  privacidad: { nombre: "Política de privacidad", enlace: "privacidad.html" },
};

// contador: muestra lo que falta leer (js/comun.js).
const PANEL_PERFIL = [
  {
    titulo: "Lo que hago en el barrio",
    accesos: [
      { nombre: "Mis publicaciones", icono: "list-checks", enlace: "publicaciones.html" },
      { nombre: "Mis clasificados", icono: "tag", enlace: "clasificados.html#mis-clasificados" },
      { nombre: "Mis actividades", icono: "calendar", enlace: "actividades.html#mis-actividades" },
      { nombre: "Mis favoritos", icono: "heart", enlace: "clasificados.html#guardados" },
      { nombre: "Mis emprendimientos", icono: "store", enlace: "#emprendimientos" },
    ],
  },
  {
    titulo: "Mi cuenta",
    accesos: [
      { nombre: "Mensajes", icono: "message-circle", enlace: "mensajes.html", contador: "mensajes" },
      { nombre: "Notificaciones", icono: "bell", enlace: "notificaciones.html", contador: "notificaciones" },
      { nombre: "Configuración", icono: "settings", enlace: "#editar" },
      { nombre: "Privacidad y seguridad", icono: "shield", enlace: "#privacidad" },
    ],
  },
  {
    titulo: "Ayuda",
    accesos: [
      { nombre: "Cómo se usa", icono: "info", enlace: "guia.html" },
      { nombre: "Escribirle a la administración", icono: "message-circle", enlace: "contacto.html" },
    ],
  },
];
const PANEL_ADMINISTRACION = { titulo: "Administración", accesos: [{ nombre: "Panel de administración", icono: "shield", enlace: "admin.html" }] };

const ESTADOS_FICHA = {
  pendiente: { nombre: "En revisión", tono: "arena" },
  cambios_solicitados: { nombre: "Te pidieron cambios", tono: "terracota" },
  aprobado: { nombre: "Publicado", tono: "salvia" },
  rechazado: { nombre: "No aprobado", tono: "marron" },
  suspendido: { nombre: "Suspendido", tono: "marron" },
};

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
function Identificacion({ residencia_verificada_en: verificada, correoComprobado: correoConfirmado }) {
  return `<ul class="identificacion">
    <li class="identificacion--si">${Icono("check")}<span>Cuenta registrada</span></li>
    <li${correoConfirmado ? ' class="identificacion--si"' : ""}>${Icono(correoConfirmado ? "check" : "clock")}<span>${correoConfirmado ? "Correo confirmado" : "Correo sin confirmar"}</span></li>
    <li${verificada ? ' class="identificacion--si"' : ""}>${Icono(verificada ? "check" : "info")}<span>${verificada
      ? "Vecino verificado"
      : "Residencia sin verificar"}</span></li>
  </ul>`;
}

function TarjetaPerfil(perfil) {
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
    ${Identificacion(perfil)}
    <a class="boton boton--secundario" href="#editar">${Icono("pencil")}Editar mis datos</a>
  </article>`;
}

function AccesoPanel({ nombre, icono, enlace, contador }) {
  return `<li><a href="${enlace}">${Icono(icono)}<span>${nombre}</span>${Contador(contador)}${Icono("chevron-right")}</a></li>`;
}

function Panel(rol) {
  return [...PANEL_PERFIL, ...(rol === "usuario" ? [] : [PANEL_ADMINISTRACION])].map(({ titulo, accesos }) => `<section class="panel">
    <h2>${titulo}</h2>
    <ul>${accesos.map(AccesoPanel).join("")}</ul>
  </section>`).join("");
}

function Suspension({ motivo, hasta }) {
  return `<p class="nota">${Icono("lock")}<span><strong>Tu cuenta está suspendida ${hasta ? `hasta: ${momentoLegible(hasta)}` : "sin fecha de fin"}.</strong>
    Podés mirar, pero no publicar ni escribir a otros vecinos. Motivo: ${texto(motivo)}<br>
    <a class="enlace" href="contacto.html#cuenta">Pedir que lo revisen</a></span></p>`;
}

function MiEmprendimiento({ id, nombre, estado, motivo_estado: motivo, propuesta, preparada }) {
  const clave = encodeURIComponent(id);
  return `<li class="tarjeta-admin">
    <div class="administrar__titulo"><h2>${texto(nombre)}</h2>${Estado(preparada ? { nombre: "Falta tu autorización", tono: "terracota" } : ESTADOS_FICHA[estado])}</div>
    ${propuesta ? "<p>Tus últimos cambios están en revisión.</p>" : ""}
    ${motivo ? `<p><strong>Mensaje de la administración:</strong> ${texto(motivo)}</p>` : ""}
    <div class="botones-viaje">
      ${estado === "suspendido" ? "" : `<a class="boton boton--secundario" href="publicar-emprendimiento.html?id=${clave}">${Icono("pencil")}${preparada ? "Revisar y autorizar" : "Editar"}</a>`}
      ${estado === "aprobado" ? `<a class="boton boton--secundario" href="emprendimiento.html?id=${clave}">Ver ficha</a>` : ""}
    </div>
  </li>`;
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
