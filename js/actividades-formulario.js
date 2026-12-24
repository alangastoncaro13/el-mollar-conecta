// Formulario de Actividades: campos, validación y lectura.
// Usa Campo() y Casilla() de componentes-directorio.js y las piezas de comunidad.js.

const CON_ARANCEL = "modalidad=organizada&costo=arancelada";

function CampoTexto({ nombre, etiqueta, ayuda, maximo, filas, opcional }) {
  const id = `actividad-${nombre}`;
  const atributos = `id="${id}" name="${nombre}" maxlength="${maximo}" data-publico${opcional ? "" : " required"}${ayuda ? ` aria-describedby="${id}-ayuda"` : ""}`;
  return Campo({ id, etiqueta, ayuda, opcional, control: filas ? `<textarea ${atributos} rows="${filas}"></textarea>` : `<input ${atributos}>` });
}

function CampoLista({ nombre, etiqueta, ayuda, lista, requerido }) {
  const id = `actividad-${nombre}`;
  return Campo({ id, etiqueta, ayuda, control: `<select id="${id}" name="${nombre}"${requerido ? " required" : ""}>${opciones(lista)}</select>` });
}

function CamposActividad() {
  const hoy = ahoraEnSalta().slice(0, 10);
  return `
    <fieldset id="grupo-modalidad"><legend>¿Qué querés proponer?</legend>
      ${Object.entries(MODALIDADES).map(([valor, { nombre, detalle }], i) => Opcion({ nombre: "modalidad", valor, etiqueta: `<strong>${nombre}</strong><br>${detalle}`, elegida: i === 0 })).join("")}
    </fieldset>
    ${CampoTexto({ nombre: "titulo", etiqueta: "Nombre de la actividad", maximo: 60 })}
    ${CampoLista({ nombre: "categoria", etiqueta: "Categoría", requerido: true, lista: [["", "Elegí una categoría"], ...CATEGORIAS_ACTIVIDADES.map(({ id, nombre }) => [id, nombre])] })}
    ${CampoTexto({ nombre: "descripcion", etiqueta: "Descripción", ayuda: "La ven todos. No escribas teléfonos, domicilios ni nombres de menores.", maximo: 800, filas: 4 })}
    <div>
      ${Campo({ id: "actividad-imagen", etiqueta: "Imagen", opcional: true, ayuda: "JPG, PNG o WebP de hasta 5 MB. Sin chicos ni personas que no hayan dado permiso.", control: `<input id="actividad-imagen" type="file" accept="${TIPOS_IMAGEN.join(",")}" aria-describedby="actividad-imagen-ayuda">` })}
      <div class="vista-previa" id="vista-previa"></div>
      <p class="campo__ayuda" id="mensaje-imagen" role="status"></p>
    </div>

    <div data-si="modalidad=encuentro|organizada">${GrupoOpciones("¿Se repite?", "repite", [["no", "Es una sola vez"], ["si", "Es recurrente"]])}</div>
    <div class="campos-viaje" data-si="repite=si">
      ${CampoLista({ nombre: "frecuencia", etiqueta: "Frecuencia", lista: Object.entries(FRECUENCIAS).map(([id, { nombre }]) => [id, nombre]) })}
    </div>
    <fieldset data-si="repite=si&frecuencia=personalizada"><legend>Días</legend>
      <div class="opciones">${[1, 2, 3, 4, 5, 6, 0].map((dia) => Casilla({ nombre: "dias", valor: dia, etiqueta: DIAS[dia].charAt(0).toUpperCase() + DIAS[dia].slice(1) })).join("")}</div>
    </fieldset>
    <p class="nota" data-si="modalidad=interes">${Icono("info")}<span>Si todavía no hay un día elegido, dejá la fecha y los horarios vacíos.</span></p>
    ${Campo({ id: "actividad-fecha", etiqueta: '<span id="etiqueta-fecha">Fecha</span>', control: `<input id="actividad-fecha" name="fecha" type="date" min="${hoy}">` })}
    <div class="grupo-horario">
      ${Campo({ id: "actividad-desde", etiqueta: "Empieza", control: '<input id="actividad-desde" name="desde" type="time">' })}
      ${Campo({ id: "actividad-hasta", etiqueta: "Termina (estimado)", control: '<input id="actividad-hasta" name="hasta" type="time">' })}
    </div>
    <div data-si="repite=si">${Campo({ id: "actividad-fin", etiqueta: "Se repite hasta", opcional: true, control: `<input id="actividad-fin" name="fin" type="date" min="${hoy}">` })}</div>

    ${CampoTexto({ nombre: "zona", etiqueta: "Lugar o zona aproximada", ayuda: "Por ejemplo, cerca de la plaza. El punto exacto lo cargás después y lo ven solo quienes participan.", maximo: 60 })}
    <div data-si="modalidad=encuentro|organizada">${Campo({ id: "actividad-cupo", etiqueta: "Cantidad máxima de participantes", opcional: true, control: '<input id="actividad-cupo" name="cupo" type="number" inputmode="numeric" min="1" max="500" step="1">' })}</div>
    ${CampoLista({ nombre: "publico", etiqueta: "¿Para quién es?", ayuda: "Los menores participan con autorización y acompañados por un adulto responsable.", lista: Object.entries(PUBLICOS) })}
    ${CampoTexto({ nombre: "requisitos", etiqueta: "Requisitos para participar", maximo: 300, filas: 2, opcional: true })}
    ${CampoTexto({ nombre: "materiales", etiqueta: "Materiales necesarios", maximo: 300, filas: 2, opcional: true })}

    <div data-si="modalidad=organizada">${GrupoOpciones("Costo", "costo", [["gratuita", "Gratuita"], ["arancelada", "Arancelada"]])}</div>
    <div class="campos-dobles" data-si="${CON_ARANCEL}">
      ${Campo({ id: "actividad-precio", etiqueta: "Precio en pesos", control: '<input id="actividad-precio" name="precio" type="number" inputmode="numeric" min="1" max="99999999" step="1" required>' })}
      ${CampoLista({ nombre: "por", etiqueta: "Se cobra", lista: Object.entries(UNIDADES_PRECIO) })}
    </div>
    <p class="nota" data-si="${CON_ARANCEL}">${Icono("store")}<span>Se va a mostrar como actividad <strong>comercial</strong>. El pago es directo entre las partes: El Mollar Conecta no cobra ni pide comisión.</span></p>

    ${CampoTexto({ nombre: "organizador", etiqueta: "Quién organiza", ayuda: "Tu nombre de pila o el nombre del grupo.", maximo: 40 })}
    <div data-si="modalidad=organizada">${CampoLista({ nombre: "emprendimiento", etiqueta: "¿La organiza un emprendimiento del directorio?", ayuda: "Solo aparecen los que administrás. Se vincula con su ficha y se muestra como comercial.", lista: [["", "No"]] })}</div>
    <div id="grupo-proximamente"><div data-si="modalidad=encuentro|organizada">${Casilla({ nombre: "proximamente", etiqueta: "Mostrarla como próximamente y abrir las inscripciones más adelante." })}</div></div>
    ${Casilla({ nombre: "condiciones", etiqueta: 'Leí las <a class="enlace" href="#condiciones">condiciones de uso</a>. La actividad es legal y segura, y me hago responsable de organizarla.', requerida: true })}`;
}

// Acomoda lo que depende de la modalidad: en los grupos se define la frecuencia
// y la fecha es opcional.
function ajustarFormulario(formulario) {
  const { modalidad, repite, frecuencia, fecha, desde, hasta } = formulario.elements;
  const grupo = modalidad.value === "interes";
  if (grupo) repite.value = "si";
  [...frecuencia.options].forEach((opcion) => {
    const soloGrupos = Boolean(FRECUENCIAS[opcion.value].soloGrupos);
    opcion.hidden = soloGrupos && !grupo;
    opcion.disabled = opcion.hidden;
    if (opcion.hidden && opcion.selected) frecuencia.value = "semanal";
  });
  fecha.required = !grupo || Boolean(desde.value || hasta.value);
  desde.required = !grupo || Boolean(fecha.value);
  hasta.required = desde.required;
  document.getElementById("etiqueta-fecha").textContent = `${repite.value === "si" ? "Primera fecha" : "Fecha"}${grupo ? " (opcional)" : ""}`;
  actualizarCondicionales(formulario);
}

function leerActividad(formulario, imagen) {
  const datos = new FormData(formulario);
  const leer = (nombre) => (datos.get(nombre) || "").trim();
  const modalidad = leer("modalidad");
  const emprendimiento = leer("emprendimiento");
  const recurrencia = { frecuencia: leer("frecuencia") };
  if (recurrencia.frecuencia === "personalizada") recurrencia.dias = datos.getAll("dias").map(Number).sort();
  if (leer("fin")) recurrencia.fin = leer("fin");
  return {
    modalidad,
    ...Object.fromEntries(["categoria", "titulo", "descripcion", "fecha", "desde", "hasta", "zona", "publico", "requisitos", "materiales"].map((campo) => [campo, leer(campo)])),
    cupo: Number(leer("cupo")) || null,
    recurrencia: recurrencia.frecuencia ? recurrencia : null,
    arancel: leer("costo") === "arancelada" ? { precio: Number(leer("precio")), por: leer("por") } : null,
    proximamente: datos.has("proximamente"),
    organizador: { nombre: leer("organizador"), ...(emprendimiento && { emprendimiento }) },
    imagen,
  };
}

// Pasa una actividad existente al formulario para editarla.
function completarActividad(formulario, actividad) {
  const { elements } = formulario;
  const { recurrencia, arancel, organizador } = actividad;
  ["modalidad", "categoria", "titulo", "descripcion", "fecha", "desde", "hasta", "zona", "publico", "requisitos", "materiales"]
    .forEach((campo) => { elements[campo].value = actividad[campo]; });
  elements.cupo.value = actividad.cupo || "";
  elements.repite.value = recurrencia ? "si" : "no";
  elements.frecuencia.value = recurrencia?.frecuencia || "semanal";
  elements.fin.value = recurrencia?.fin || "";
  elements.dias.forEach((dia) => { dia.checked = Boolean(recurrencia?.dias?.includes(Number(dia.value))); });
  elements.costo.value = arancel ? "arancelada" : "gratuita";
  elements.precio.value = arancel?.precio || "";
  elements.por.value = arancel?.por || "persona";
  elements.organizador.value = organizador.nombre;
  elements.emprendimiento.value = organizador.emprendimiento || "";
  elements.condiciones.checked = true;
}

// Suma las reglas que el navegador no conoce. Devuelve true si está todo bien;
// si no, el navegador señala el primer campo con error.
function validarActividad(formulario) {
  const { titulo, descripcion, fecha, desde, hasta, fin, dias } = formulario.elements;
  formulario.querySelectorAll("[data-publico]").forEach((control) => {
    const vacio = control.required && !control.value.trim();
    control.setCustomValidity(vacio ? "Completá este campo." : datoPersonal(control.value));
  });
  [titulo, descripcion].forEach((control) => {
    if (!control.validationMessage) control.setCustomValidity(actividadNoPermitida(control.value));
  });
  // Al editar, la fecha original se puede conservar aunque ya haya pasado.
  if (fecha.value && desde.value && fecha.value !== fecha.dataset.original && `${fecha.value}T${desde.value}` <= ahoraEnSalta()) {
    desde.setCustomValidity("Ese horario ya pasó.");
  } else if (desde.value && hasta.value && hasta.value <= desde.value) {
    hasta.setCustomValidity("Tiene que terminar después de empezar, el mismo día.");
  }
  if (!fin.disabled && fin.value && fecha.value && fin.value < fecha.value) fin.setCustomValidity("No puede ser antes de la primera fecha.");
  const [primero] = dias;
  primero.setCustomValidity(!primero.disabled && ![...dias].some(({ checked }) => checked) ? "Elegí al menos un día." : "");
  return formulario.reportValidity();
}
