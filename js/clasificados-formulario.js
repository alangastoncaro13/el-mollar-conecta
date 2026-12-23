// Formulario de Clasificados: campos, fotos, validación y lectura.
// Usa Campo() y Casilla() de componentes-directorio.js y las piezas de comunidad.js.

const PRECIO_MAXIMO = 999999999999;

function CampoImporte({ id, nombre, etiqueta, precio = "", moneda = "ARS", obligatorio, opcional }) {
  return `<div class="importe">
    ${Campo({ id, etiqueta, opcional, control: `<input id="${id}" name="${nombre}" type="number" inputmode="numeric" min="1" max="${PRECIO_MAXIMO}" step="1" value="${precio || ""}"${obligatorio ? " required" : ""}>` })}
    ${Campo({ id: `${id}-moneda`, etiqueta: "Moneda", control: `<select id="${id}-moneda" name="${nombre}Moneda">${opciones(Object.keys(MONEDAS).map((clave) => [clave, clave]), moneda || "ARS")}</select>` })}
  </div>`;
}

function CampoPropioClasificado([nombre, { etiqueta, ayuda, valores }]) {
  const id = `clasificado-${nombre}`;
  const categorias = CATEGORIAS_CLASIFICADOS.filter(({ campos = [] }) => campos.includes(nombre)).map((categoria) => categoria.id);
  const descripcion = ayuda ? ` aria-describedby="${id}-ayuda"` : "";
  const control = valores
    ? `<select id="${id}" name="${nombre}"${descripcion}>${opciones([["", "Sin indicar"], ...valores.map((valor) => [valor, valor])])}</select>`
    : `<input id="${id}" name="${nombre}" maxlength="60" data-publico${descripcion}>`;
  return `<div data-si="categoria=${categorias.join("|")}">${Campo({ id, etiqueta, ayuda, opcional: true, control })}</div>`;
}

// Los inmuebles no llevan estado ni entrega. El primer valor vacío muestra esos
// campos también mientras no se eligió una categoría.
function CamposClasificado() {
  const conProducto = ["", ...CATEGORIAS_CLASIFICADOS.filter(({ esInmueble }) => !esInmueble).map(({ id }) => id)].join("|");
  const siHayProducto = `tipo=vendo|intercambio|regalo&categoria=${conProducto}`;
  return `
    ${GrupoOpciones("¿Qué querés publicar?", "tipo", Object.entries(TIPOS_CLASIFICADO).map(([valor, { nombre }]) => [valor, nombre]))}
    <div>
      ${Campo({ id: "clasificado-fotos", etiqueta: "Fotografías", opcional: true, ayuda: `Hasta ${LIMITES_CLASIFICADOS.fotos}, en JPG, PNG o WebP de hasta 5 MB. Que no se vean personas, patentes ni direcciones.`, control: `<input id="clasificado-fotos" type="file" multiple accept="${TIPOS_IMAGEN.join(",")}" aria-describedby="clasificado-fotos-ayuda">` })}
      <ul class="fotos-elegidas" id="fotos-elegidas"></ul>
      <p class="campo__ayuda" id="mensaje-fotos" role="status"></p>
    </div>
    ${Campo({ id: "clasificado-categoria", etiqueta: "Categoría", control: `<select id="clasificado-categoria" name="categoria" required>${opciones([["", "Elegí una categoría"], ...CATEGORIAS_CLASIFICADOS.map(({ id, nombre }) => [id, nombre])])}</select>` })}
    ${Campo({ id: "clasificado-titulo", etiqueta: "Título", control: '<input id="clasificado-titulo" name="titulo" maxlength="60" required data-publico>' })}
    ${Campo({ id: "clasificado-descripcion", etiqueta: "Descripción", ayuda: "La ven todos. No escribas teléfonos, domicilios ni documentos.", control: '<textarea id="clasificado-descripcion" name="descripcion" rows="4" maxlength="800" required data-publico aria-describedby="clasificado-descripcion-ayuda"></textarea>' })}
    <div data-si="${siHayProducto}">${Campo({ id: "clasificado-condicion", etiqueta: "Estado del producto", control: `<select id="clasificado-condicion" name="condicion" required>${opciones([["", "Elegí el estado"], ...Object.entries(CONDICIONES_PRODUCTO)])}</select>` })}</div>
    ${Object.entries(CAMPOS_CLASIFICADO).map(CampoPropioClasificado).join("")}
    <div data-si="tipo=vendo">
      ${CampoImporte({ id: "clasificado-precio", nombre: "precio", etiqueta: "Precio", obligatorio: true })}
      ${Casilla({ nombre: "negociable", etiqueta: "Precio negociable" })}
    </div>
    <div data-si="tipo=busco">${CampoImporte({ id: "clasificado-presupuesto", nombre: "presupuesto", etiqueta: "Presupuesto máximo", opcional: true })}</div>
    <div data-si="tipo=intercambio">${Campo({ id: "clasificado-cambio", etiqueta: "¿Qué te interesa a cambio?", control: '<input id="clasificado-cambio" name="aCambio" maxlength="80" required data-publico>' })}</div>
    ${Campo({ id: "clasificado-zona", etiqueta: "Zona aproximada", ayuda: "Por ejemplo, cerca de la plaza. Sin la dirección exacta.", control: '<input id="clasificado-zona" name="zona" maxlength="50" required data-publico aria-describedby="clasificado-zona-ayuda">' })}
    <fieldset data-si="${siHayProducto}"><legend>Entrega o retiro</legend>
      ${Object.entries(ENTREGAS).map(([valor, etiqueta]) => Casilla({ nombre: "entregas", valor, etiqueta })).join("")}
    </fieldset>
    <div data-si="tipo=regalo">
      ${Casilla({ nombre: "enAyuda", etiqueta: "Mostrar también en las donaciones de Ayuda vecinal. Es la misma publicación, no se duplica (próximamente)." })}
    </div>
    ${Casilla({ nombre: "condiciones", etiqueta: 'Leí las <a class="enlace" href="#condiciones">condiciones de uso</a>. No es un producto prohibido y puedo ofrecerlo.', requerida: true })}`;
}

function FotosElegidas(fotos) {
  return fotos.map((foto, i) => `<li>
    <img src="${texto(direccionFoto(foto, 240, 240))}" alt="Foto ${i + 1}">
    ${i === 0 ? '<span class="fotos-elegidas__principal">Principal</span>' : `<button class="enlace" type="button" data-foto-principal="${i}">Poner primera<span class="solo-lector"> la foto ${i + 1}</span></button>`}
    <button class="fotos-elegidas__quitar" type="button" data-quitar-foto="${i}" aria-label="Quitar foto ${i + 1}">${Icono("trash-2")}</button>
  </li>`).join("");
}

function leerClasificado(formulario, fotos) {
  const datos = new FormData(formulario);
  const leer = (nombre) => (datos.get(nombre) || "").trim();
  const tipo = leer("tipo");
  const importe = tipo === "busco" ? "presupuesto" : "precio";
  const precio = Number(leer(importe)) || null;
  return {
    tipo,
    categoria: leer("categoria"),
    titulo: leer("titulo"),
    descripcion: leer("descripcion"),
    condicion: leer("condicion"),
    precio,
    moneda: precio ? leer(`${importe}Moneda`) : "",
    negociable: datos.has("negociable"),
    aCambio: leer("aCambio"),
    zona: leer("zona"),
    entregas: datos.getAll("entregas"),
    enAyuda: datos.has("enAyuda"),
    detalles: Object.fromEntries(Object.keys(CAMPOS_CLASIFICADO).map((campo) => [campo, leer(campo)]).filter(([, valor]) => valor)),
    fotos,
  };
}

// Pasa una publicación existente al formulario para editarla.
function completarFormulario(formulario, clasificado) {
  const { elements } = formulario;
  ["tipo", "categoria", "titulo", "descripcion", "zona"].forEach((campo) => { elements[campo].value = clasificado[campo]; });
  elements.condicion.value = clasificado.condicion || "";
  elements.aCambio.value = clasificado.aCambio || "";
  elements.negociable.checked = Boolean(clasificado.negociable);
  elements.condiciones.checked = true;
  elements.enAyuda.checked = Boolean(clasificado.enAyuda);
  elements.entregas.forEach((casilla) => { casilla.checked = clasificado.entregas.includes(casilla.value); });
  Object.keys(CAMPOS_CLASIFICADO).forEach((campo) => { elements[campo].value = clasificado.detalles[campo] || ""; });
  const importe = clasificado.tipo === "busco" ? "presupuesto" : "precio";
  elements[importe].value = clasificado.precio || "";
  elements[`${importe}Moneda`].value = clasificado.moneda || "ARS";
}

// Suma las reglas que el navegador no conoce. Devuelve true si está todo bien;
// si no, el navegador señala el primer campo con error.
function validarClasificado(formulario) {
  const { titulo, descripcion, entregas, categoria } = formulario.elements;
  const patentes = categoria.value === "vehiculos";
  formulario.querySelectorAll("[data-publico]").forEach((control) => {
    const vacio = control.required && !control.value.trim();
    control.setCustomValidity(vacio ? "Completá este campo." : datoPersonal(control.value, { patentes }));
  });
  [titulo, descripcion].forEach((control) => {
    if (!control.validationMessage) control.setCustomValidity(productoProhibido(control.value));
  });
  const [primera] = entregas;
  const faltaEntrega = !primera.disabled && ![...entregas].some(({ checked }) => checked);
  primera.setCustomValidity(faltaEntrega ? "Elegí al menos una forma de entrega o retiro." : "");
  return formulario.reportValidity();
}
