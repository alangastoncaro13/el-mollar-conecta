// Componentes del panel de administración. Reciben datos y devuelven HTML.

const SECCIONES_ADMIN = {
  resumen: { nombre: "Resumen" },
  reportes: { nombre: "Reportes", permiso: "ver_reportes" },
  publicaciones: { nombre: "Publicaciones", permiso: "ocultar_publicaciones" },
  consultas: { nombre: "Consultas", soloAdministracion: true },
  usuarios: { nombre: "Usuarios", permiso: "suspender_cuentas" },
  emprendimientos: { nombre: "Emprendimientos", permiso: "revisar_emprendimientos" },
  invitaciones: { nombre: "Invitaciones", soloAdministracion: true },
  comunicados: { nombre: "Comunicados", soloAdministracion: true },
  ajustes: { nombre: "Ajustes", soloAdministracion: true },
  registro: { nombre: "Registro", soloAdministracion: true },
};

const METRICAS = {
  usuarios: ["Usuarios registrados"],
  usuarios_activos: ["Usuarios activos", "Entraron en los últimos 30 días"],
  publicaciones_activas: ["Publicaciones activas", "Abiertas y sin vencer"],
  viajes: ["Viajes publicados"],
  colaboraciones: ["Colaboraciones", "Ayudas aceptadas"],
  clasificados: ["Clasificados publicados"],
  actividades: ["Actividades publicadas"],
  emprendimientos: ["Emprendimientos", "Aprobados"],
  solicitudes_pendientes: ["Emprendimientos por revisar", "", "emprendimientos"],
  reportes_pendientes: ["Reportes abiertos", "", "reportes"],
  consultas_pendientes: ["Consultas sin responder", "", "consultas"],
};

const PERMISOS_MODERACION = {
  ver_reportes: "Atender reportes",
  ocultar_publicaciones: "Ocultar publicaciones",
  suspender_cuentas: "Suspender cuentas",
  revisar_emprendimientos: "Revisar emprendimientos",
};
const ROLES_ADMIN = { usuario: "Vecino", moderador: "Moderación", administrador: "Administración" };
const ESTADOS_EMPRENDIMIENTO = {
  pendiente: { nombre: "Por revisar", tono: "terracota" },
  cambios_solicitados: { nombre: "Esperando cambios", tono: "arena" },
  aprobado: { nombre: "Publicado", tono: "salvia" },
  rechazado: { nombre: "No aprobado", tono: "marron" },
  suspendido: { nombre: "Suspendido", tono: "marron" },
};
const ESTADOS_REPORTE = {
  pendiente: { nombre: "Pendiente", tono: "terracota" },
  en_revision: { nombre: "En revisión", tono: "arena" },
  resuelto: { nombre: "Resuelto", tono: "salvia" },
  desestimado: { nombre: "Desestimado", tono: "marron" },
};
const COSAS_REPORTADAS = { publicacion: "Publicación", persona: "Persona", emprendimiento: "Emprendimiento", conversacion: "Conversación" };
const NOMBRES_MODULO = { viajes: "Viaje", ayuda: "Ayuda vecinal", clasificados: "Clasificado", actividades: "Actividad" };

const ACCIONES_REGISTRO = {
  suspender_cuenta: "Suspendió una cuenta",
  reactivar_cuenta: "Reactivó una cuenta",
  verificar_residencia: "Verificó una residencia",
  quitar_verificacion: "Quitó una verificación",
  asignar_rol: "Cambió un rol",
  ocultar_publicacion: "Ocultó una publicación",
  restaurar_publicacion: "Restauró una publicación",
  pedir_cambios_publicacion: "Pidió cambios en una publicación",
  reporte_en_revision: "Tomó un reporte",
  reporte_resuelto: "Resolvió un reporte",
  reporte_desestimado: "Desestimó un reporte",
  revisar_conversacion: "Leyó una conversación reportada",
  aprobar_emprendimiento: "Aprobó un emprendimiento",
  pedir_cambios_emprendimiento: "Pidió cambios en un emprendimiento",
  rechazar_emprendimiento: "Rechazó un emprendimiento",
  suspender_emprendimiento: "Suspendió un emprendimiento",
  reactivar_emprendimiento: "Reactivó un emprendimiento",
  editar_emprendimiento: "Corrigió una ficha",
  asignar_responsable: "Asignó un responsable",
  quitar_responsable: "Quitó un responsable",
  guardar_categoria: "Guardó una categoría",
  publicar_comunicado: "Publicó un comunicado",
  retirar_comunicado: "Retiró un comunicado",
  guardar_configuracion: "Cambió un límite",
  preparar_emprendimiento: "Preparó una ficha",
  descartar_ficha: "Descartó una ficha preparada",
  crear_invitacion: "Creó una invitación",
  anular_invitacion: "Anuló una invitación",
  usar_invitacion: "Se sumó con una invitación",
  responder_consulta: "Respondió una consulta",
};

let numeroCampo = 0;

// Una medida que se confirma con un formulario. El nombre de la acción está en
// MEDIDAS (js/admin-pagina.js); los demás datos viajan en data-*.
function Medida(accion, nombre, datos, { motivo = "Motivo", ayuda = "", campos = "", confirmar = nombre } = {}) {
  numeroCampo += 1;
  const id = `motivo-${numeroCampo}`;
  const atributos = Object.entries(datos).map(([clave, valor]) => ` data-${clave}="${texto(valor)}"`).join("");
  return `<details class="medida">
    <summary class="boton boton--secundario">${nombre}</summary>
    <form class="medida__formulario" data-medida="${accion}"${atributos}>
      ${campos}
      ${motivo ? Campo({ id, etiqueta: motivo, ayuda, control: `<textarea id="${id}" name="motivo" rows="2" minlength="5" maxlength="500" required${ayuda ? ` aria-describedby="${id}-ayuda"` : ""}></textarea>` }) : ""}
      <p class="error-formulario" role="alert" hidden></p>
      <button class="boton" type="submit">${confirmar}</button>
    </form>
  </details>`;
}

function CampoAdmin(etiqueta, control, opciones = {}) {
  numeroCampo += 1;
  const id = `campo-${numeroCampo}`;
  return Campo({ id, etiqueta, ...opciones, control: control.replace(/^<(\w+)/, `<$1 id="${id}"${opciones.ayuda ? ` aria-describedby="${id}-ayuda"` : ""}`) });
}

function Vacio(mensaje) {
  return `<p class="sin-resultados">${mensaje}</p>`;
}

function Metrica(clave, valor, puedeVer) {
  const [nombre, detalle, seccion] = METRICAS[clave];
  const contenido = `<strong>${valor.toLocaleString("es-AR")}</strong><span>${nombre}</span>${detalle ? `<small>${detalle}</small>` : ""}`;
  return `<li>${seccion && puedeVer(seccion) ? `<a class="metrica" href="#${seccion}">${contenido}</a>` : `<div class="metrica">${contenido}</div>`}</li>`;
}

// Reportes

function TarjetaReporte(reporte, puede) {
  const { id, sobre, motivo, detalle, copia, estado, resolucion, atendido_por: atendio, creado_en: fecha, publicacion_id: publicacion, modulo, oculta, emprendimiento_id: emprendimiento, conversacion, reportado, reportado_id: cuenta, autor } = reporte;
  const abierto = ["pendiente", "en_revision"].includes(estado);
  const enlace = publicacion ? enlacePublicacion(modulo, publicacion) : (emprendimiento && `emprendimiento.html?id=${encodeURIComponent(emprendimiento)}`);
  return `<li class="tarjeta-admin">
    <div class="administrar__titulo"><h2>${MOTIVOS_REPORTE[motivo]}</h2>${Estado(ESTADOS_REPORTE[estado])}</div>
    <p>${COSAS_REPORTADAS[sobre]}${reportado ? ` de <strong>${texto(reportado)}</strong>` : ""}. Lo reportó ${texto(autor || "una cuenta eliminada")} · ${momentoLegible(fecha)}</p>
    ${detalle ? `<p class="viaje__observaciones">${texto(detalle)}</p>` : ""}
    ${copia ? `<details class="copia"><summary>Lo que decía al reportarlo</summary><p>${texto(copia)}</p></details>` : ""}
    ${enlace ? `<p><a class="enlace" href="${texto(enlace)}">Abrir lo reportado</a>${oculta ? " (ya está oculto)" : ""}</p>` : ""}
    ${resolucion ? `<p><strong>Resolución${atendio ? ` de ${texto(atendio)}` : ""}:</strong> ${texto(resolucion)}</p>` : ""}
    ${abierto ? `<div class="medidas">
      ${estado === "pendiente" ? `<button class="boton" type="button" data-tomar="${id}">Tomar</button>` : ""}
      ${conversacion ? Medida("revisar", "Leer la conversación", { id }, { motivo: "¿Por qué hace falta leerla?", ayuda: "Queda registrado quién la leyó y por qué. Muestra hasta 50 mensajes anteriores al reporte." }) : ""}
      ${publicacion && !oculta && puede("ocultar_publicaciones") ? MedidasPublicacion({ id: publicacion, oculta }) : ""}
      ${cuenta && puede("suspender_cuentas") ? MedidaSuspender(cuenta) : ""}
      ${Medida("resolver", "Resolver", { id }, { motivo: "¿Qué se hizo?" })}
      ${Medida("desestimar", "Desestimar", { id }, { motivo: "¿Por qué no corresponde?" })}
    </div><div data-mensajes></div>` : ""}
  </li>`;
}

function MensajesRevisados(mensajes) {
  return `<ol class="mensajes mensajes--revision">${mensajes.map(({ nombre, reportado, texto: contenido, creado_en: fecha }) => `<li class="mensaje${reportado ? "" : " mensaje--propio"}">
    <strong>${texto(nombre || "Cuenta eliminada")}${reportado ? " (reportado)" : ""}</strong><p>${texto(contenido)}</p><small>${momentoLegible(fecha)}</small></li>`).join("")}</ol>`;
}

// Consultas

function TarjetaConsulta({ id, tema, texto: consulta, respuesta, autor, suspendida, respondida_por: respondio, creado_en: fecha }) {
  return `<li class="tarjeta-admin">
    <div class="administrar__titulo"><h2>${TEMAS_CONSULTA[tema]}</h2>${suspendida ? Estado({ nombre: "Cuenta suspendida", tono: "terracota" }) : ""}</div>
    <p>De <strong>${texto(autor)}</strong> · ${momentoLegible(fecha)}</p>
    <p class="viaje__observaciones">${texto(consulta)}</p>
    ${respuesta ? `<p><strong>Respuesta${respondio ? ` de ${texto(respondio)}` : ""}:</strong> ${texto(respuesta)}</p>`
    : `<div class="medidas">${Medida("consulta", "Responder", { id }, { motivo: "Respuesta", ayuda: "La lee solo esta persona, firmada por la administración.", confirmar: "Enviar respuesta" })}</div>`}
  </li>`;
}

// Publicaciones

function MedidasPublicacion({ id, oculta, cambios_pedidos: cambios }) {
  const restaurar = oculta || cambios
    ? Medida("restaurar", oculta ? "Restaurar" : "Dar por corregida", { id }) : "";
  return `${restaurar}${oculta ? "" : Medida("ocultar", "Ocultar", { id }, { ayuda: "Se lo mostramos a quien publicó." })}
    ${oculta ? "" : Medida("pedir_cambios", "Pedir cambios", { id }, { motivo: "¿Qué tiene que cambiar?" })}`;
}

function FilaPublicacionAdmin(publicacion) {
  const { id, modulo, titulo, nombre, creado_en: fecha, oculta, motivo_oculta: motivo, cambios_pedidos: cambios, reportes } = publicacion;
  return `<li class="tarjeta-admin">
    <div class="administrar__titulo"><h2><a class="enlace" href="${enlacePublicacion(modulo, id)}">${texto(titulo)}</a></h2>
      ${oculta ? Estado({ nombre: "Oculta", tono: "terracota" }) : (cambios ? Estado({ nombre: "Esperando cambios", tono: "arena" }) : "")}</div>
    <p>${NOMBRES_MODULO[modulo]} de ${texto(nombre)} · ${momentoLegible(fecha)}${reportes ? ` · ${plural(reportes, "reporte", "reportes")}` : ""}</p>
    ${motivo || cambios ? `<p><strong>Motivo:</strong> ${texto(motivo || cambios)}</p>` : ""}
    <div class="medidas">${MedidasPublicacion(publicacion)}</div>
  </li>`;
}

// Usuarios

function MedidaSuspender(id) {
  return Medida("suspender", "Suspender cuenta", { id }, {
    ayuda: "Se lo mostramos a la persona.",
    campos: CampoAdmin("Duración", `<select name="dias">${opciones([[7, "7 días"], [30, "30 días"], [90, "90 días"], ["", "Sin fecha de fin"]])}</select>`),
  });
}

function CamposRol({ rol, permisos }) {
  return `${CampoAdmin("Rol", `<select name="rol">${opciones(Object.entries(ROLES_ADMIN), rol)}</select>`)}
    <fieldset><legend>Permisos, si modera</legend>
      ${Object.entries(PERMISOS_MODERACION).map(([permiso, nombre]) => `<label class="casilla"><input type="checkbox" name="permisos" value="${permiso}"${permisos.includes(permiso) ? " checked" : ""}><span>${nombre}</span></label>`).join("")}
    </fieldset>`;
}

function TarjetaUsuario(usuario, { administra, propio }) {
  const { id, nombre, zona, creado_en: fecha, correo_confirmado: correo, verificada, rol, suspension, reportes } = usuario;
  const puede = id !== propio && (administra || rol === "usuario");
  return `<li class="tarjeta-admin">
    <div class="administrar__titulo"><h2>${texto(nombre)}${id === propio ? " (vos)" : ""}</h2>
      ${suspension ? Estado({ nombre: "Suspendida", tono: "terracota" }) : Estado({ nombre: ROLES_ADMIN[rol], tono: rol === "usuario" ? "salvia" : "oliva" })}</div>
    <p>${texto(zona)} · Se sumó: ${momentoLegible(fecha)} · Correo ${correo ? "confirmado" : "sin confirmar"} · Residencia ${verificada ? "verificada" : "sin verificar"}${reportes ? ` · ${plural(reportes, "reporte recibido", "reportes recibidos")}` : ""}</p>
    ${suspension ? `<p><strong>Suspendida ${suspension.hasta ? `hasta: ${momentoLegible(suspension.hasta)}` : "sin fecha de fin"}.</strong> Motivo: ${texto(suspension.motivo)}</p>` : ""}
    <div class="medidas">
      ${puede ? (suspension ? Medida("reactivar", "Reactivar cuenta", { id }) : MedidaSuspender(id)) : ""}
      ${administra ? Medida("verificar", verificada ? "Quitar verificación" : "Verificar residencia", { id, verificada: !verificada }, {
    motivo: verificada ? "Motivo" : "¿Cómo se comprobó?", ayuda: "No copies números ni datos de documentos.",
  }) : ""}
      ${administra && id !== propio ? Medida("rol", "Cambiar rol", { id }, { motivo: "", campos: CamposRol(usuario), confirmar: "Guardar rol" }) : ""}
      <button class="enlace" type="button" data-antecedentes="${id}">Ver historial</button>
    </div>
    <div data-historial></div>
  </li>`;
}

function Antecedente({ accion, motivo, objetivo, actor, usuario, creado_en: fecha }) {
  return `<li class="antecedente"><strong>${ACCIONES_REGISTRO[accion] || texto(accion)}</strong>
    ${usuario ? `<span>Cuenta: ${texto(usuario)}</span>` : ""}
    ${objetivo ? `<span>${texto(objetivo)}</span>` : ""}${motivo ? `<span>Motivo: ${texto(motivo)}</span>` : ""}
    <small>${texto(actor || "Directo en la base de datos")} · ${momentoLegible(fecha)}</small></li>`;
}

// Emprendimientos

const CAMPOS_FICHA = {
  nombre: "Nombre", categoria: "Categoría", resumen: "En una frase", descripcion: "Descripción", ofrece: "Productos o servicios",
  modalidad: "Cómo trabaja", horarios: "Horarios", zona: "Zona", web: "Página web", contactos: "Contacto público", portada: "Imagen",
};

function valorFicha(campo, valor) {
  if (!valor || !valor.length) return "";
  if (campo === "categoria") return texto(buscarCategoria(valor)?.nombre || valor);
  if (campo === "ofrece") return valor.map(texto).join("<br>");
  if (campo === "contactos") return valor.map(({ tipo, valor: dato }) => `${texto(CONTACTOS[tipo]?.nombre || tipo)}: ${texto(dato)}`).join("<br>");
  if (campo === "portada") return `<img class="ficha-admin__imagen" src="${texto(direccionFoto(fotoGuardada(valor)))}" alt="Imagen enviada">`;
  return texto(valor);
}

// Con una propuesta se muestran solo los campos que cambian.
function DatosFicha(emprendimiento) {
  const { propuesta } = emprendimiento;
  return `<dl class="caracteristicas">${Object.entries(CAMPOS_FICHA).map(([campo, nombre]) => {
    const antes = valorFicha(campo, emprendimiento[campo]);
    const despues = propuesta ? valorFicha(campo, propuesta[campo]) : "";
    if (propuesta ? antes === despues : !antes) return "";
    return `<div><dt>${nombre}</dt><dd>${propuesta ? `<del>${antes || "Sin completar"}</del><br><ins>${despues || "Sin completar"}</ins>` : antes}</dd></div>`;
  }).join("")}</dl>`;
}

function CamposFichaAdmin(ficha) {
  const entrada = (campo, maximo, atributos = "") => `<input name="${campo}" maxlength="${maximo}" value="${texto(ficha[campo] || "")}" ${atributos}>`;
  const area = (campo, maximo, valor = ficha[campo] || "") => `<textarea name="${campo}" rows="4" maxlength="${maximo}">${texto(valor)}</textarea>`;
  return `
    ${CampoAdmin("Nombre", entrada("nombre", 80, "required"))}
    ${CampoAdmin("Categoría", `<select name="categoria" required>${opciones(CATEGORIAS.map(({ id, nombre }) => [id, nombre]), ficha.categoria)}</select>`)}
    ${CampoAdmin("En una frase", entrada("resumen", 200, 'required minlength="10"'))}
    ${CampoAdmin("Frase de la pantalla de inicio", entrada("lema", 80), { opcional: true })}
    ${CampoAdmin("Descripción", area("descripcion", 1200), { opcional: true })}
    ${CampoAdmin("Productos o servicios", area("ofrece", 1200, ficha.ofrece.join("\n")), { opcional: true, ayuda: "Uno por línea." })}
    ${CampoAdmin("Cómo trabaja", entrada("modalidad", 300), { opcional: true })}
    ${CampoAdmin("Horarios", entrada("horarios", 120), { opcional: true })}
    ${CampoAdmin("Zona", entrada("zona", 80), { opcional: true })}
    ${CampoAdmin("Página web", entrada("web", 300, 'pattern="https://.+" title="Tiene que empezar con https://"'), { opcional: true })}
    <label class="casilla"><input type="checkbox" name="proxima_apertura"${ficha.proxima_apertura ? " checked" : ""}><span>Próxima apertura</span></label>`;
}

function TarjetaEmprendimientoAdmin(emprendimiento, administra) {
  const { id, nombre, estado, propuesta, motivo_estado: motivo, responsable, contacto, cuentas, preparada } = emprendimiento;
  const porRevisar = estado === "pendiente" || propuesta;
  const estadoFicha = preparada ? { nombre: "Sin autorizar", tono: "arena" } : ESTADOS_EMPRENDIMIENTO[estado];
  return `<li class="tarjeta-admin">
    <div class="administrar__titulo"><h2>${estado === "aprobado" ? `<a class="enlace" href="emprendimiento.html?id=${encodeURIComponent(id)}">${texto(nombre)}</a>` : texto(nombre)}</h2>
      ${Estado(propuesta ? { nombre: "Cambios por revisar", tono: "terracota" } : estadoFicha)}</div>
    ${preparada ? `<p>${cuentas.length ? "Ya tiene responsable. Falta que la revise y autorice la publicación." : "La preparó la administración. Falta invitar a su responsable, que la revisa y la autoriza."}</p>` : ""}
    ${motivo ? `<p><strong>Último motivo:</strong> ${texto(motivo)}</p>` : ""}
    <details class="copia"${porRevisar ? " open" : ""}><summary>${propuesta ? "Cambios pedidos" : "Datos"}</summary>${DatosFicha(emprendimiento)}</details>
    ${responsable ? `<p>Contacto privado: ${texto(responsable)}, ${texto(contacto)}</p>` : ""}
    <p>Administran la ficha: ${cuentas.length
    ? cuentas.map(({ id: cuenta, nombre: persona }) => `${texto(persona)}${administra ? ` <button class="enlace" type="button" data-quitar-responsable="${cuenta}" data-id="${texto(id)}">Quitar<span class="solo-lector"> a ${texto(persona)}</span></button>` : ""}`).join(", ")
    : "nadie todavía"}</p>
    <div class="medidas">
      ${porRevisar ? `<button class="boton" type="button" data-aprobar="${texto(id)}">Aprobar</button>` : ""}
      ${porRevisar && !propuesta ? Medida("negocio", "Pedir cambios", { id, decision: "pedir_cambios" }, { motivo: "¿Qué tiene que cambiar?" }) : ""}
      ${administra && !cuentas.length ? '<a class="boton boton--secundario" href="#invitaciones">Invitar a su responsable</a>' : ""}
      ${administra && preparada && !cuentas.length ? Medida("descartar", "Descartar", { id }, { motivo: "", confirmar: "Sí, borrar la ficha" }) : ""}
      ${!preparada && (porRevisar || estado === "cambios_solicitados") ? Medida("negocio", propuesta ? "No aplicar los cambios" : "Rechazar", { id, decision: "rechazar" }) : ""}
      ${["suspendido", "rechazado"].includes(estado) ? `<button class="boton boton--secundario" type="button" data-reactivar="${texto(id)}">Publicar otra vez</button>` : ""}
      ${estado === "aprobado" ? Medida("negocio", "Suspender", { id, decision: "suspender" }) : ""}
      ${Medida("ficha", "Corregir ficha", { id }, { campos: CamposFichaAdmin(emprendimiento), confirmar: "Guardar" })}
      ${administra ? Medida("responsable", "Asignar responsable", { id }, { motivo: "", campos: CampoAdmin("Cuenta", '<select name="usuario" required data-usuarios></select>'), confirmar: "Asignar" }) : ""}
    </div>
  </li>`;
}

// Invitaciones

function InvitacionNueva({ enlace, para }) {
  const mensaje = `¡Hola! Te invito a sumarte a El Mollar Conecta, la plataforma gratuita de los vecinos. Con este enlace creás tu cuenta y elegís tu contraseña: ${enlace}\n\nEs personal, sirve una sola vez y vence en unos días.`;
  return `<section class="tarjeta-admin" id="invitacion-nueva" role="status">
    <h2>Invitación lista para ${texto(para)}</h2>
    <p>Mandásela solo a esa persona. Por seguridad no la volvemos a mostrar: si se pierde, creá otra.</p>
    ${CampoAdmin("Enlace", `<input type="text" readonly data-enlace value="${texto(enlace)}">`)}
    <div class="medidas">
      <button class="boton" type="button" data-copiar-enlace>Copiar enlace</button>
      <a class="boton boton--secundario" href="https://wa.me/?text=${encodeURIComponent(mensaje)}" target="_blank" rel="noopener">${Icono("message-circle")}Mandar por WhatsApp</a>
    </div>
  </section>`;
}

function FormInvitar(sinResponsable) {
  return `<form class="formulario" data-medida="invitar">
    ${CampoAdmin("¿Para quién es?", '<input name="para" required minlength="2" maxlength="60" autocomplete="off">', { ayuda: "Solo para reconocerla en esta lista. Se borra cuando la persona se suma." })}
    ${CampoAdmin("Emprendimiento que va a quedar a su cargo", `<select name="emprendimiento">${opciones([["", "Ninguno, solo su cuenta"], ...sinResponsable.map(({ id, nombre }) => [id, nombre])])}</select>`)}
    <p class="error-formulario" role="alert" hidden></p>
    <button class="boton" type="submit">Crear invitación</button>
  </form>`;
}

function FilaInvitacion({ id, para, emprendimiento, creada_en: creada, vence_en: vence, usada_en: usada, vencida }) {
  const estado = usada ? { nombre: "Usada", tono: "salvia" } : (vencida ? { nombre: "Vencida", tono: "marron" } : { nombre: "Sin usar", tono: "arena" });
  return `<li class="tarjeta-admin">
    <div class="administrar__titulo"><h2>${texto(para || "Cuenta eliminada")}</h2>${Estado(estado)}</div>
    <p>${emprendimiento ? `${texto(emprendimiento)} · ` : ""}${usada ? `Se sumó: ${momentoLegible(usada)}` : `Creada: ${momentoLegible(creada)} · Vence: ${momentoLegible(vence)}`}</p>
    ${usada ? "" : `<div class="medidas"><button class="boton boton--secundario" type="button" data-anular="${id}">Anular</button></div>`}
  </li>`;
}

function FormCategoria({ id = "", nombre = "", icono = "shapes", color = "arena", activa = true } = {}) {
  return `<details class="medida"><summary class="boton boton--secundario">${id ? `${texto(nombre)}${activa ? "" : " (desactivada)"}` : "Nueva categoría"}</summary>
    <form class="medida__formulario" data-medida="categoria" data-id="${texto(id)}">
      ${CampoAdmin("Nombre", `<input name="nombre" required minlength="3" maxlength="60" value="${texto(nombre)}">`)}
      ${CampoAdmin("Icono", `<select name="icono">${opciones(Object.keys(ICONOS).map((clave) => [clave, clave]), icono)}</select>`)}
      ${CampoAdmin("Color", `<select name="color">${opciones(["oliva", "verde", "salvia", "arena", "terracota", "marron"].map((tono) => [tono, tono]), color)}</select>`)}
      <label class="casilla"><input type="checkbox" name="activa"${activa ? " checked" : ""}><span>Se puede elegir</span></label>
      <p class="error-formulario" role="alert" hidden></p>
      <button class="boton" type="submit">Guardar</button>
    </form></details>`;
}

function FormLimite({ clave, valor, descripcion }) {
  return `<form class="limite" data-medida="limite" data-id="${clave}">
    ${CampoAdmin(descripcion, `<input name="valor" type="number" min="0" max="100000" required value="${valor}">`)}
    <button class="boton boton--secundario" type="submit">Guardar</button>
    <p class="error-formulario" role="alert" hidden></p>
  </form>`;
}

function ComunicadoAdmin({ id, tipo, titulo, cuerpo, publica_en: publica, vence_en: vence, retirado_en: retirado }) {
  const ahora = new Date();
  const [nombre, tono] = [[retirado, "Retirado", "marron"], [new Date(vence) <= ahora, "Vencido", "marron"], [new Date(publica) > ahora, "Programado", "arena"], [true, "Publicado", "salvia"]]
    .find(([corresponde]) => corresponde).slice(1);
  return `<li class="tarjeta-admin">
    <div class="administrar__titulo"><h2>${texto(titulo)}</h2>${Estado({ nombre, tono })}</div>
    <p>${TIPOS_COMUNICADO[tipo]} · Desde: ${momentoLegible(publica)} · Hasta: ${momentoLegible(vence)}</p>
    <p class="comunicado__cuerpo">${texto(cuerpo)}</p>
    ${["Publicado", "Programado"].includes(nombre) ? `<div class="medidas">${Medida("retirar", "Retirar", { id })}</div>` : ""}
  </li>`;
}
