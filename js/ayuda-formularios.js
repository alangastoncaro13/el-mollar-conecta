// Formulario de Ayuda vecinal: campos, validación y lectura.
// Usa Campo() y Casilla() de componentes-directorio.js y las piezas de comunidad.js.

const TIPOS_IMAGEN = ["image/jpeg", "image/png", "image/webp"];
const PESO_MAXIMO_IMAGEN = 5 * 1024 * 1024;

function opcionesCategoriaAyuda(primera) {
  return opciones([["", primera], ...CATEGORIAS_AYUDA.map(({ id, nombre }) => [id, nombre])]);
}

// Cada categoría pregunta la fecha a su manera. Solo queda habilitada una.
function CampoFechaAyuda({ id, fecha, fechaPasada }) {
  const hoy = ahoraEnSalta().slice(0, 10);
  return `<div data-si="categoria=${id}">${Campo({
    id: `ayuda-fecha-${id}`,
    etiqueta: fecha,
    opcional: true,
    control: `<input id="ayuda-fecha-${id}" name="fecha" type="date" ${fechaPasada ? "max" : "min"}="${hoy}">`,
  })}</div>`;
}

function CampoPropioAyuda([nombre, { etiqueta, ayuda, tipo, valores, solo }]) {
  const id = `ayuda-${nombre}`;
  const categorias = CATEGORIAS_AYUDA.filter(({ campos = [] }) => campos.includes(nombre)).map((categoria) => categoria.id);
  const descripcion = ayuda ? ` aria-describedby="${id}-ayuda"` : "";
  const controles = {
    texto: () => `<input id="${id}" name="${nombre}" maxlength="60" data-publico${descripcion}>`,
    fecha: () => `<input id="${id}" name="${nombre}" type="date" min="${ahoraEnSalta().slice(0, 10)}"${descripcion}>`,
    opciones: () => `<select id="${id}" name="${nombre}"${descripcion}>${opciones([["", "Sin indicar"], ...valores.map((valor) => [valor, valor])])}</select>`,
  };
  return `<div data-si="categoria=${categorias.join("|")}${solo ? `&tipo=${solo}` : ""}">
    ${Campo({ id, etiqueta, ayuda, opcional: true, control: controles[tipo]() })}
  </div>`;
}

function CamposAyuda() {
  return `
    ${GrupoOpciones("¿Qué querés publicar?", "tipo", Object.entries(TIPOS_AYUDA).map(([valor, { nombre }]) => [valor, nombre]))}
    ${Campo({ id: "ayuda-categoria", etiqueta: "Categoría", control: `<select id="ayuda-categoria" name="categoria" required>${opcionesCategoriaAyuda("Elegí una categoría")}</select>` })}
    ${Campo({ id: "ayuda-titulo", etiqueta: "Título", control: '<input id="ayuda-titulo" name="titulo" maxlength="60" required data-publico>' })}
    ${Campo({ id: "ayuda-descripcion", etiqueta: "Descripción", ayuda: "La ven todos. No escribas teléfonos, domicilios ni documentos.", control: '<textarea id="ayuda-descripcion" name="descripcion" rows="3" maxlength="400" required data-publico aria-describedby="ayuda-descripcion-ayuda"></textarea>' })}
    ${CATEGORIAS_AYUDA.filter(({ fecha }) => fecha).map(CampoFechaAyuda).join("")}
    ${Object.entries(CAMPOS_AYUDA).map(CampoPropioAyuda).join("")}
    ${Campo({ id: "ayuda-zona", etiqueta: "Zona aproximada", ayuda: "Por ejemplo, cerca de la plaza. Sin la dirección exacta.", control: '<input id="ayuda-zona" name="zona" maxlength="50" required data-publico aria-describedby="ayuda-zona-ayuda">' })}
    <div>
      ${Campo({ id: "ayuda-imagen", etiqueta: "Imagen", opcional: true, ayuda: "JPG, PNG o WebP, hasta 5 MB. Que no se vean personas, patentes ni direcciones.", control: `<input id="ayuda-imagen" name="imagen" type="file" accept="${TIPOS_IMAGEN.join(",")}" aria-describedby="ayuda-imagen-ayuda">` })}
      <div class="vista-previa" id="vista-previa" hidden>
        <img alt="Vista previa de la imagen elegida">
        <button class="enlace" type="button" data-quitar-imagen>Quitar imagen</button>
      </div>
    </div>
    ${Campo({ id: "ayuda-observaciones", etiqueta: "Observaciones", opcional: true, ayuda: "Por ejemplo, en qué horarios podés.", control: '<textarea id="ayuda-observaciones" name="observaciones" rows="2" maxlength="200" data-publico aria-describedby="ayuda-observaciones-ayuda"></textarea>' })}
    ${Casilla({ nombre: "condiciones", etiqueta: 'Leí las <a class="enlace" href="#condiciones">condiciones de uso</a>. Es una colaboración voluntaria, sin pagos.', requerida: true })}`;
}

// imagen: dirección local de la vista previa, o "".
function leerAyuda(formulario, imagen) {
  const datos = new FormData(formulario);
  const leer = (nombre) => (datos.get(nombre) || "").trim();
  const detalles = Object.fromEntries(Object.keys(CAMPOS_AYUDA)
    .map((campo) => [campo, leer(campo)])
    .filter(([, valor]) => valor));
  return {
    tipo: leer("tipo"),
    categoria: leer("categoria"),
    titulo: leer("titulo"),
    descripcion: leer("descripcion"),
    fecha: leer("fecha"),
    zona: leer("zona"),
    observaciones: leer("observaciones"),
    detalles,
    imagen,
  };
}

function errorDeImagen(archivo) {
  if (!archivo) return "";
  if (!TIPOS_IMAGEN.includes(archivo.type)) return "Elegí una imagen JPG, PNG o WebP.";
  return archivo.size > PESO_MAXIMO_IMAGEN ? "La imagen pesa más de 5 MB." : "";
}

// Suma las reglas que el navegador no conoce. Devuelve true si está todo bien;
// si no, el navegador señala el primer campo con error.
function validarAyuda(formulario) {
  formulario.querySelectorAll("[data-publico]").forEach((control) => {
    const vacio = control.required && !control.value.trim();
    control.setCustomValidity(vacio ? "Completá este campo." : datoNoPermitido(control.value));
  });

  const { imagen, devolucion } = formulario.elements;
  const { fecha } = leerAyuda(formulario, "");
  imagen.setCustomValidity(errorDeImagen(imagen.files[0]));
  devolucion.setCustomValidity(devolucion.value && devolucion.value < fecha ? "La devolución tiene que ser después del préstamo." : "");
  return formulario.reportValidity();
}
