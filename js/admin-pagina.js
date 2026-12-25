// Arma admin.html. Lo que se puede ver y hacer lo decide la base de datos: acá
// solo se ocultan las secciones que no corresponden.

const contenidoAdmin = document.getElementById("contenido-admin");
document.querySelectorAll("[data-icono]").forEach((lugar) => { lugar.innerHTML = Icono(lugar.dataset.icono); });
let permisos = [];
let administra = false;
let miCuenta = "";

const puede = (permiso) => permisos.includes(permiso);
function puedeVer(seccion) {
  const { permiso, soloAdministracion } = SECCIONES_ADMIN[seccion];
  return soloAdministracion ? administra : !permiso || puede(permiso);
}

const lista = (elementos, vacio) => (elementos.length ? `<ul class="lista-admin">${elementos.join("")}</ul>` : Vacio(vacio));
const interruptor = (clave, etiqueta, marcado) => `<label class="casilla"><input type="checkbox" data-filtro="${clave}"${marcado ? " checked" : ""}><span>${etiqueta}</span></label>`;
// La invitación recién creada. Se muestra una sola vez.
let invitacionNueva = null;
const filtros = { cerrados: false, respondidas: false, medidas: false, busqueda: "" };

const DIBUJOS = {
  async resumen() {
    const { rol, metricas } = await Conexion.llamar("admin_resumen");
    return `<p>Entraste como <strong>${ROLES_ADMIN[rol]}</strong>. Son cantidades reales, contadas en este momento.</p>
      <ul class="metricas">${Object.keys(METRICAS).map((clave) => Metrica(clave, metricas[clave], puedeVer)).join("")}</ul>`;
  },

  async reportes() {
    const reportes = await Conexion.llamar("admin_reportes", { p_cerrados: filtros.cerrados });
    return interruptor("cerrados", "Ver los cerrados", filtros.cerrados)
      + lista(reportes.map((reporte) => TarjetaReporte(reporte, puede)), filtros.cerrados ? "No hay reportes cerrados." : "No hay reportes por atender.");
  },

  async consultas() {
    const consultas = await Conexion.llamar("admin_consultas", { p_respondidas: filtros.respondidas });
    return interruptor("respondidas", "Ver las respondidas", filtros.respondidas)
      + lista(consultas.map(TarjetaConsulta), filtros.respondidas ? "Todavía no respondiste ninguna." : "No hay consultas sin responder.");
  },

  async publicaciones() {
    const publicaciones = await Conexion.llamar("admin_publicaciones", { p_ocultas: filtros.medidas });
    return interruptor("medidas", "Solo ocultas o con cambios pedidos", filtros.medidas)
      + lista(publicaciones.map(FilaPublicacionAdmin), "No hay publicaciones.");
  },

  async usuarios() {
    const usuarios = await Conexion.llamar("admin_usuarios", { p_buscar: filtros.busqueda });
    return `<form class="buscar-admin" data-buscar role="search">
        ${CampoAdmin("Buscar por nombre", `<input name="busqueda" type="search" maxlength="40" value="${texto(filtros.busqueda)}">`)}
        <button class="boton boton--secundario" type="submit">Buscar</button>
      </form>
      <p class="campo__ayuda">No mostramos correos, teléfonos ni apellidos: no hacen falta para administrar. Se ven hasta 50 cuentas, primero las más nuevas.</p>
      ${lista(usuarios.map((usuario) => TarjetaUsuario(usuario, { administra, propio: miCuenta })), "No encontramos cuentas.")}`;
  },

  async emprendimientos() {
    const emprendimientos = await Conexion.llamar("admin_emprendimientos");
    return `<p class="campo__ayuda">Las condiciones son las mismas para todos. El directorio los muestra en orden alfabético.</p>
      ${administra ? '<a class="boton" href="publicar-emprendimiento.html?preparar">Preparar la ficha de otra persona</a>' : ""}
      ${lista(emprendimientos.map((emprendimiento) => TarjetaEmprendimientoAdmin(emprendimiento, administra)), "No hay emprendimientos.")}
      <h2>Categorías</h2>
      <div class="medidas">${CATEGORIAS.map(FormCategoria).join("")}${FormCategoria()}</div>`;
  },

  async invitaciones() {
    const [invitaciones, emprendimientos] = await Promise.all([Conexion.llamar("admin_invitaciones"), Conexion.llamar("admin_emprendimientos")]);
    const nueva = invitacionNueva;
    invitacionNueva = null;
    return `${nueva ? InvitacionNueva(nueva) : ""}
      <p class="campo__ayuda">Para sumar vecinos de a uno mientras el registro está cerrado. Si es por un emprendimiento, primero <a class="enlace" href="publicar-emprendimiento.html?preparar">prepará su ficha</a>. La persona crea su cuenta con su correo y su contraseña, revisa la ficha y la autoriza. Después la aprobás.</p>
      ${FormInvitar(emprendimientos.filter(({ cuentas }) => !cuentas.length))}
      <h2>Anteriores</h2>
      ${lista(invitaciones.map(FilaInvitacion), "Todavía no invitaste a nadie.")}`;
  },

  async comunicados() {
    const comunicados = await Conexion.llamar("admin_comunicados");
    const hoy = ahoraEnSalta().slice(0, 10);
    const dia = (nombre, valor) => `<input name="${nombre}" type="date" required min="${hoy}" max="${sumarDias(hoy, 365)}" value="${valor}">`;
    return `<form class="formulario" data-medida="comunicado">
        ${CampoAdmin("Tipo", `<select name="tipo">${opciones(Object.entries(TIPOS_COMUNICADO))}</select>`)}
        ${CampoAdmin("Título", '<input name="titulo" required minlength="3" maxlength="90">')}
        ${CampoAdmin("Mensaje", '<textarea name="cuerpo" rows="4" required minlength="3" maxlength="1500"></textarea>')}
        <div class="campos-dobles">
          ${CampoAdmin("Se publica el", dia("publica", hoy))}
          ${CampoAdmin("Se muestra hasta el", dia("vence", sumarDias(hoy, 7)))}
        </div>
        <p class="campo__ayuda">Lo ve cualquiera que entre al sitio y le llega una notificación a cada cuenta. Siempre sale firmado por la administración de El Mollar Conecta, con la aclaración de que no es un aviso oficial del barrio ni de una autoridad.</p>
        <p class="error-formulario" role="alert" hidden></p>
        <button class="boton" type="submit">Publicar comunicado</button>
      </form>
      <h2>Anteriores</h2>
      ${lista(comunicados.map(ComunicadoAdmin), "No hay comunicados.")}`;
  },

  async ajustes() {
    const [limites, imagenes] = await Promise.all([Conexion.llamar("admin_configuracion"), Conexion.llamar("admin_imagenes_sin_uso")]);
    return `<h2>Límites de uso</h2>
      <p class="campo__ayuda">Evitan el abuso y que se llene el espacio gratuito.</p>
      ${limites.map(FormLimite).join("")}
      <h2>Imágenes sin uso</h2>
      <p>${imagenes.length ? `Hay ${plural(imagenes.length, "archivo", "archivos")} que ninguna publicación usa.` : "No hay archivos sueltos."}</p>
      ${imagenes.length ? '<button class="boton boton--secundario" type="button" data-limpiar-imagenes>Borrarlos</button>' : ""}`;
  },

  async registro() {
    const registro = await Conexion.llamar("admin_registro");
    return `<p class="campo__ayuda">Queda anotado todo lo que hace la administración. No se puede modificar desde el sitio.</p>
      ${registro.length ? `<ol class="lista-admin" id="lista-registro">${registro.map(Antecedente).join("")}</ol>` : Vacio("Todavía no hay nada registrado.")}
      ${registro.length === 100 ? `<button class="boton boton--secundario" type="button" data-mas-registro="${registro.at(-1).id}">Ver anteriores</button>` : ""}`;
  },
};

const MEDIDAS = {
  resolver: ({ id, motivo }) => Conexion.llamar("atender_reporte", { p_id: id, p_estado: "resuelto", p_resolucion: motivo }),
  desestimar: ({ id, motivo }) => Conexion.llamar("atender_reporte", { p_id: id, p_estado: "desestimado", p_resolucion: motivo }),
  consulta: ({ id, motivo }) => Conexion.llamar("responder_consulta", { p_id: id, p_respuesta: motivo }),
  ocultar: ({ id, motivo }) => Conexion.llamar("moderar_publicacion", { p_id: id, p_accion: "ocultar", p_motivo: motivo }),
  restaurar: ({ id, motivo }) => Conexion.llamar("moderar_publicacion", { p_id: id, p_accion: "restaurar", p_motivo: motivo }),
  pedir_cambios: ({ id, motivo }) => Conexion.llamar("moderar_publicacion", { p_id: id, p_accion: "pedir_cambios", p_motivo: motivo }),
  suspender: ({ id, motivo, dias }) => Conexion.llamar("suspender_cuenta", { p_usuario: id, p_motivo: motivo, p_dias: dias ? Number(dias) : null }),
  reactivar: ({ id, motivo }) => Conexion.llamar("reactivar_cuenta", { p_usuario: id, p_motivo: motivo }),
  verificar: ({ id, motivo, verificada }) => Conexion.llamar("verificar_residencia", { p_usuario: id, p_verificada: verificada === "true", p_motivo: motivo }),
  rol: ({ id, rol }, datos) => Conexion.llamar("asignar_rol", { usuario: id, nuevo_rol: rol, nuevos_permisos: rol === "moderador" ? datos.getAll("permisos") : [] }),
  negocio: ({ id, decision, motivo }) => Conexion.llamar("revisar_emprendimiento", { p_id: id, p_decision: decision, p_motivo: motivo }),
  async ficha({ id, motivo, ofrece, proxima_apertura: proxima, ...datos }) {
    const actual = (await Conexion.llamar("admin_emprendimientos")).find((ficha) => ficha.id === id);
    delete datos.medida;
    await Conexion.llamar("editar_ficha", {
      p_id: id,
      p_motivo: motivo,
      p_datos: { ...datos, ofrece: ofrece.split("\n").map((item) => item.trim()).filter(Boolean), contactos: actual.contactos, portada: actual.portada, proxima_apertura: proxima === "on" },
    });
  },
  responsable: ({ id, usuario }) => Conexion.llamar("asignar_responsable", { p_emprendimiento: id, p_usuario: usuario }),
  async descartar({ id }) {
    const portada = await Conexion.llamar("descartar_ficha", { p_id: id });
    await Imagenes.borrar(portada ? [portada] : []);
  },
  async invitar({ para, emprendimiento }) {
    const codigo = await Conexion.llamar("crear_invitacion", { p_para: para, p_emprendimiento: emprendimiento || null });
    invitacionNueva = { para, enlace: new URL(`cuenta.html#invitacion=${codigo}`, location.href).href };
  },
  async categoria({ id, nombre, icono, color, activa }) {
    const clave = id || nombre.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
    if (!id && buscarCategoria(clave)) throw new Error("Ya hay una categoría con ese nombre.");
    await Conexion.llamar("guardar_categoria", { p_id: clave, p_nombre: nombre, p_icono: icono, p_color: color, p_activa: activa === "on" });
    await Directorio.cargar();
  },
  comunicado: ({ tipo, titulo, cuerpo, publica, vence }) => Conexion.llamar("publicar_comunicado", { p_tipo: tipo, p_titulo: titulo, p_cuerpo: cuerpo, p_publica: publica, p_vence: vence }),
  retirar: ({ id, motivo }) => Conexion.llamar("retirar_comunicado", { p_id: id, p_motivo: motivo }),
  limite: ({ id, valor }) => Conexion.llamar("guardar_configuracion", { p_clave: id, p_valor: Number(valor) }),
};

async function mostrarSeccion(alNavegar) {
  const pedida = location.hash.slice(1);
  const seccion = Object.hasOwn(SECCIONES_ADMIN, pedida) && puedeVer(pedida) ? pedida : "resumen";
  const { nombre } = SECCIONES_ADMIN[seccion];
  document.title = `${nombre} | Administración | El Mollar Conecta`;
  document.getElementById("titulo-admin").textContent = nombre;
  document.querySelectorAll("#secciones-admin a").forEach((enlace) => {
    if (enlace.hash === `#${seccion}`) enlace.setAttribute("aria-current", "page");
    else enlace.removeAttribute("aria-current");
  });
  contenidoAdmin.innerHTML = await DIBUJOS[seccion]();
  if (alNavegar) {
    document.getElementById("titulo-admin").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

contenidoAdmin.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const formulario = evento.target;
  const boton = formulario.querySelector('[type="submit"]');
  const datos = new FormData(formulario);
  if (formulario.matches("[data-buscar]")) {
    filtros.busqueda = datos.get("busqueda").trim();
    ocupar(boton, () => mostrarSeccion());
    return;
  }
  const { medida } = formulario.dataset;
  const valores = { ...Object.fromEntries(datos), ...formulario.dataset };
  if (medida === "revisar") {
    ocupar(boton, async () => {
      const mensajes = await Conexion.llamar("revisar_conversacion", { p_reporte: valores.id, p_justificacion: valores.motivo });
      formulario.closest("details").open = false;
      formulario.closest(".tarjeta-admin").querySelector("[data-mensajes]").innerHTML = MensajesRevisados(mensajes);
    }, formulario);
    return;
  }
  ocupar(boton, async () => {
    await MEDIDAS[medida](valores, datos);
    await mostrarSeccion();
    mostrarAviso("Listo, quedó guardado");
  }, formulario);
});

const BOTONES = {
  "[data-tomar]": ({ tomar }) => Conexion.llamar("atender_reporte", { p_id: tomar, p_estado: "en_revision" }),
  "[data-aprobar]": ({ aprobar }) => Conexion.llamar("revisar_emprendimiento", { p_id: aprobar, p_decision: "aprobar" }),
  "[data-anular]": ({ anular }) => Conexion.llamar("anular_invitacion", { p_id: anular }),
  "[data-reactivar]": ({ reactivar }) => Conexion.llamar("revisar_emprendimiento", { p_id: reactivar, p_decision: "reactivar" }),
  "[data-quitar-responsable]": ({ quitarResponsable, id }) => Conexion.llamar("asignar_responsable", { p_emprendimiento: id, p_usuario: quitarResponsable, p_asignar: false }),
  "[data-limpiar-imagenes]": async () => Conexion.pedir(Conexion.cliente.storage.from(DEPOSITO_IMAGENES).remove(await Conexion.llamar("admin_imagenes_sin_uso"))),
};

contenidoAdmin.addEventListener("click", ({ target }) => {
  const selector = Object.keys(BOTONES).find((clave) => target.closest(clave));
  if (selector) {
    const boton = target.closest(selector);
    ocupar(boton, async () => {
      await BOTONES[selector](boton.dataset);
      await mostrarSeccion();
      mostrarAviso("Listo, quedó guardado");
    });
  }
  if (target.closest("[data-copiar-enlace]")) {
    const campo = contenidoAdmin.querySelector("[data-enlace]");
    campo.select();
    navigator.clipboard.writeText(campo.value).then(() => mostrarAviso("Enlace copiado"), () => mostrarAviso("No se pudo copiar. Mantené apretado el enlace"));
  }
  const historial = target.closest("[data-antecedentes]");
  if (historial) {
    ocupar(historial, async () => {
      const antecedentes = await Conexion.llamar("admin_antecedentes", { p_usuario: historial.dataset.antecedentes });
      historial.closest(".tarjeta-admin").querySelector("[data-historial]").innerHTML = antecedentes.length
        ? `<ol>${antecedentes.map(Antecedente).join("")}</ol>` : "<p>No tiene medidas anteriores.</p>";
    });
  }
  const mas = target.closest("[data-mas-registro]");
  if (mas) {
    ocupar(mas, async () => {
      const registro = await Conexion.llamar("admin_registro", { p_antes: Number(mas.dataset.masRegistro) });
      document.getElementById("lista-registro").insertAdjacentHTML("beforeend", registro.map(Antecedente).join(""));
      if (registro.length) mas.dataset.masRegistro = registro.at(-1).id;
      mas.hidden = registro.length < 100;
    });
  }
});

contenidoAdmin.addEventListener("change", ({ target }) => {
  if (!target.dataset.filtro) return;
  filtros[target.dataset.filtro] = target.checked;
  intentar(() => mostrarSeccion());
});

// Las cuentas para elegir se piden recién al abrir "Asignar responsable".
contenidoAdmin.addEventListener("toggle", ({ target }) => {
  const selector = target.open && target.querySelector("select[data-usuarios]:empty");
  if (!selector) return;
  intentar(async () => {
    const usuarios = await Conexion.llamar("admin_usuarios");
    selector.innerHTML = opciones([["", "Elegí una cuenta"], ...usuarios.map(({ id, nombre, zona }) => [id, `${nombre} (${zona})`])]);
  });
}, true);

intentar(async () => {
  if (!hayIngreso()) return;
  let resumen;
  try {
    resumen = await Conexion.llamar("admin_resumen");
  } catch (error) {
    document.getElementById("titulo-admin").textContent = "Administración";
    contenidoAdmin.innerHTML = Vacio(texto(error.message));
    return;
  }
  permisos = resumen.permisos;
  administra = resumen.rol === "administrador";
  miCuenta = await Conexion.idUsuario();
  await Directorio.cargar();
  mostrar("secciones-admin", Object.entries(SECCIONES_ADMIN).filter(([seccion]) => puedeVer(seccion))
    .map(([seccion, { nombre }]) => `<li><a href="#${seccion}">${nombre}</a></li>`).join(""));
  await mostrarSeccion();
  window.addEventListener("hashchange", () => intentar(() => mostrarSeccion(true)));
});
