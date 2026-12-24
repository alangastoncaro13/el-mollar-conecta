// Solicitud para sumar un emprendimiento, o para cambiar uno propio con
// publicar-emprendimiento.html?id=... Nada se publica hasta que la
// administración lo aprueba.
//
// Con ?preparar, la administración deja lista la ficha de otra persona. No la
// autoriza por ella: eso lo hace su responsable, con este mismo formulario.

const TIPOS_CONTACTO = [["", "Sin publicar"], ...Object.entries(CONTACTOS).map(([tipo, { nombre }]) => [tipo, nombre])];
const CONTACTOS_PUBLICOS = 2;
const formularioSolicitud = document.getElementById("solicitud");
const idEmprendimiento = new URLSearchParams(location.search).get("id");
const PREPARA = new URLSearchParams(location.search).has("preparar");
let portadaElegida = null;

function CampoSolicitud({ nombre, etiqueta, ayuda, opcional, maximo, filas, atributos = "" }) {
  const propiedades = `id="${nombre}" name="${nombre}" maxlength="${maximo}"${opcional ? "" : " required"}${ayuda ? ` aria-describedby="${nombre}-ayuda"` : ""} ${atributos}`;
  return Campo({ id: nombre, etiqueta, ayuda, opcional, control: filas ? `<textarea ${propiedades} rows="${filas}"></textarea>` : `<input ${propiedades}>` });
}

function CamposPublicos() {
  return `
    ${CampoSolicitud({ nombre: "nombre", etiqueta: "Nombre del emprendimiento", maximo: 80, atributos: 'minlength="2"' })}
    ${Campo({ id: "categoria", etiqueta: "Categoría", control: `<select id="categoria" name="categoria" required>${OpcionesCategoria("Elegí una categoría")}</select>` })}
    ${CampoSolicitud({ nombre: "resumen", etiqueta: "En una frase", ayuda: "Se ve en la tarjeta del directorio.", maximo: 200, atributos: 'minlength="10"' })}
    ${CampoSolicitud({ nombre: "descripcion", etiqueta: "Descripción", opcional: true, maximo: 1200, filas: 4 })}
    ${CampoSolicitud({ nombre: "ofrece", etiqueta: "Productos o servicios", ayuda: "Escribí uno por línea, hasta 20.", opcional: true, maximo: 1200, filas: 4 })}
    ${CampoSolicitud({ nombre: "modalidad", etiqueta: "Cómo trabajás", ayuda: "Por ejemplo, con turno previo.", opcional: true, maximo: 300 })}
    ${CampoSolicitud({ nombre: "horarios", etiqueta: "Horarios", opcional: true, maximo: 120 })}
    ${CampoSolicitud({ nombre: "zona", etiqueta: "Zona de atención", opcional: true, maximo: 80 })}
    ${CampoSolicitud({ nombre: "web", etiqueta: "Página web", opcional: true, maximo: 300, atributos: 'type="url" inputmode="url" pattern="https://.+" title="Tiene que empezar con https://" placeholder="https://"' })}
    <div>
      ${Campo({ id: "imagen", etiqueta: "Imagen", opcional: true, ayuda: "JPG, PNG o WebP de hasta 5 MB. Propia o con permiso para usarla.", control: `<input id="imagen" type="file" accept="${TIPOS_IMAGEN.join(",")}" aria-describedby="imagen-ayuda">` })}
      <p class="campo__ayuda" id="mensaje-imagen" role="status"></p>
      <div class="vista-previa" id="vista-previa"></div>
    </div>
    <fieldset>
      <legend>Contacto público <span class="campo__opcional">(opcional)</span></legend>
      <p class="campo__ayuda">Cargá solo lo que quieras que vea cualquiera. También te van a poder escribir en privado por acá.</p>
      ${Array.from({ length: CONTACTOS_PUBLICOS }, (_, i) => `<div class="campos-dobles">
        ${Campo({ id: `contacto-tipo-${i}`, etiqueta: "Medio", control: `<select id="contacto-tipo-${i}" name="contactoTipo">${opciones(TIPOS_CONTACTO)}</select>` })}
        ${Campo({ id: `contacto-valor-${i}`, etiqueta: "Número, correo o usuario", control: `<input id="contacto-valor-${i}" name="contactoValor" maxlength="80">` })}
      </div>`).join("")}
    </fieldset>`;
}

function CamposPrivados() {
  return `
    ${CampoSolicitud({ nombre: "responsable", etiqueta: "Responsable", ayuda: "Nombre y apellido.", maximo: 80, atributos: 'minlength="3" autocomplete="name"' })}
    ${CampoSolicitud({ nombre: "contacto", etiqueta: "Teléfono o correo", ayuda: "Para que la administración pueda consultarte.", maximo: 120, atributos: 'minlength="5"' })}`;
}

mostrar("volver-icono", Icono("arrow-left"));

function mostrarPortada(mensaje = "") {
  mostrar("vista-previa", portadaElegida
    ? `<img src="${texto(portadaElegida.src)}" alt="Imagen elegida"><button class="enlace" type="button" data-quitar-imagen>Quitar imagen</button>` : "");
  document.getElementById("mensaje-imagen").textContent = mensaje;
}

// De la ficha guardada, o de los cambios que están en revisión, al formulario.
function completarSolicitud(ficha) {
  const datos = { ...ficha, ...ficha.propuesta };
  const { elements } = formularioSolicitud;
  ["nombre", "categoria", "resumen", "descripcion", "modalidad", "horarios", "zona", "web"].forEach((campo) => { elements[campo].value = datos[campo] || ""; });
  ["responsable", "contacto"].forEach((campo) => { elements[campo].value = ficha[campo] || ""; });
  elements.ofrece.value = (datos.ofrece || []).join("\n");
  (datos.contactos || []).slice(0, CONTACTOS_PUBLICOS).forEach(({ tipo, valor }, i) => {
    elements.contactoTipo[i].value = tipo;
    elements.contactoValor[i].value = valor;
  });
  portadaElegida = datos.portada ? fotoGuardada(datos.portada) : null;
  mostrarPortada();
}

function leerSolicitud(portada) {
  const datos = new FormData(formularioSolicitud);
  const leer = (campo) => (datos.get(campo) || "").trim();
  const valores = datos.getAll("contactoValor");
  return {
    ...Object.fromEntries(["nombre", "categoria", "resumen", "descripcion", "modalidad", "horarios", "zona", "web", "responsable", "contacto"].map((campo) => [campo, leer(campo)])),
    ofrece: leer("ofrece").split("\n").map((item) => item.trim()).filter(Boolean).slice(0, 20),
    contactos: datos.getAll("contactoTipo").map((tipo, i) => ({ tipo, valor: valores[i].trim() })).filter(({ tipo, valor }) => tipo && valor),
    portada,
    autorizacion: datos.has("autorizacion"),
  };
}

const NOTAS_ESTADO = {
  pendiente: () => "Está en revisión. Si cambiás algo, revisamos la versión nueva.",
  cambios_solicitados: (motivo) => `Te pidieron cambios: ${motivo}`,
  aprobado: (motivo, propuesta) => (propuesta
    ? "Está publicado y tus últimos cambios están en revisión."
    : `Está publicado. Los cambios se ven cuando la administración los aprueba.${motivo ? ` La última vez no los aplicamos: ${motivo}` : ""}`),
  rechazado: (motivo) => `No lo aprobamos. Motivo: ${motivo}. Podés corregirlo y enviarlo otra vez.`,
  suspendido: (motivo) => `Está suspendido y no se puede editar. Motivo: ${motivo}`,
};

const NOTA_PREPARADA = "La administración preparó esta ficha con lo que conversaron. Revisala, corregí lo que haga falta y, si estás de acuerdo, autorizá su publicación.";

async function preparar() {
  await Directorio.cargar();
  mostrar("campos", CamposPublicos());
  if (PREPARA) {
    document.querySelector("h1").textContent = "Preparar una ficha";
    document.getElementById("enviar-solicitud").textContent = "Guardar la ficha";
    document.getElementById("titulo-privados").hidden = true;
    mostrar("estado-solicitud", `<p class="nota">${Icono("info")}<span>Cargá lo que conversaron. No se publica: después invitás a su responsable, que la revisa y la autoriza.</span></p>`);
    return;
  }
  mostrar("campos-privados", CamposPrivados());
  mostrar("autorizacion", Casilla({
    nombre: "autorizacion",
    etiqueta: "Soy responsable del emprendimiento y autorizo a publicar estos datos en El Mollar Conecta.",
    requerida: true,
  }));
  if (!idEmprendimiento || !hayIngreso()) return;
  const ficha = (await Conexion.llamar("mis_emprendimientos")).find(({ id }) => id === idEmprendimiento);
  if (!ficha) return;
  document.querySelector("h1").textContent = ficha.preparada ? "Revisá tu ficha" : "Editar mi emprendimiento";
  document.getElementById("enviar-solicitud").textContent = ficha.preparada ? "Autorizar y enviar" : "Enviar cambios";
  mostrar("estado-solicitud", `<p class="nota">${Icono("info")}<span>${texto(ficha.preparada ? NOTA_PREPARADA : NOTAS_ESTADO[ficha.estado](ficha.motivo_estado, ficha.propuesta))}</span></p>`);
  completarSolicitud(ficha);
  document.getElementById("enviar-solicitud").disabled = ficha.estado === "suspendido";
  formularioSolicitud.dataset.id = ficha.id;
}

formularioSolicitud.addEventListener("change", ({ target }) => {
  if (target.id !== "imagen") return;
  const [archivo] = target.files;
  const mensaje = errorDeImagen(archivo);
  if (archivo && !mensaje) portadaElegida = { archivo, src: URL.createObjectURL(archivo) };
  target.value = "";
  mostrarPortada(mensaje);
});

formularioSolicitud.addEventListener("click", ({ target }) => {
  if (!target.closest("[data-quitar-imagen]")) return;
  portadaElegida = null;
  mostrarPortada();
});

formularioSolicitud.addEventListener("submit", (evento) => {
  evento.preventDefault();
  ocupar(document.getElementById("enviar-solicitud"), async () => {
    const [portada = ""] = await Imagenes.subir(portadaElegida ? [portadaElegida] : []);
    if (PREPARA) {
      await Conexion.llamar("preparar_emprendimiento", { p_datos: leerSolicitud(portada) });
      location.href = "admin.html#invitaciones";
      return;
    }
    await Conexion.llamar("enviar_emprendimiento", { p_datos: leerSolicitud(portada), p_id: formularioSolicitud.dataset.id || null });
    document.querySelector("main").innerHTML = `<div class="sin-resultados">
      <span class="cuenta__icono">${Icono("check")}</span>
      <h1>Recibimos tu solicitud</h1>
      <p>La administración la va a revisar. Te avisamos en Notificaciones cuando haya una respuesta.</p>
      <a class="boton" href="perfil.html#emprendimientos">Ver mis emprendimientos</a></div>`;
    window.scrollTo(0, 0);
  }, formularioSolicitud);
});

intentar(preparar);
