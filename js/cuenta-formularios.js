// Campos de los formularios de cuenta y perfil, y su validación.
// Usan Campo() y Casilla() de componentes-directorio.js.

const LARGO_CONTRASENA = 8;

function CampoCorreo(id, { nombre = "correo", etiqueta = "Correo electrónico" } = {}) {
  return Campo({ id, etiqueta, control: `<input id="${id}" name="${nombre}" type="email" autocomplete="email" inputmode="email" autocapitalize="none" required maxlength="254">` });
}

// nueva: true al elegir una contraseña; false al escribir la actual.
function CampoContrasena({ id, nombre = "contrasena", etiqueta = "Contraseña", nueva = false }) {
  return `<div>
    ${Campo({
      id,
      etiqueta,
      ayuda: nueva ? `Al menos ${LARGO_CONTRASENA} caracteres. Usá una que no uses en otro sitio.` : "",
      control: `<input id="${id}" name="${nombre}" type="password" autocomplete="${nueva ? "new-password" : "current-password"}" required${nueva ? ` minlength="${LARGO_CONTRASENA}" maxlength="72" aria-describedby="${id}-ayuda"` : ""}>`,
    })}
    <label class="casilla casilla--chica"><input type="checkbox" data-mostrar="${id}"><span>Mostrar contraseña</span></label>
  </div>`;
}

function CampoZona(id, elegida = "") {
  const zonas = !elegida || ZONAS.includes(elegida) ? ZONAS : [elegida, ...ZONAS];
  return Campo({ id, etiqueta: "Barrio o zona", control: `<select id="${id}" name="zona" required>${opciones([["", "Elegí una opción"], ...zonas.map((zona) => [zona, zona])], elegida)}</select>` });
}

function CamposNombre(prefijo, { nombre = "", apellido = "" } = {}) {
  return `<div class="campos-dobles">
    ${Campo({ id: `${prefijo}-nombre`, etiqueta: "Nombre", control: `<input id="${prefijo}-nombre" name="nombre" autocomplete="given-name" required minlength="2" maxlength="60" value="${texto(nombre)}">` })}
    ${Campo({ id: `${prefijo}-apellido`, etiqueta: "Apellido", control: `<input id="${prefijo}-apellido" name="apellido" autocomplete="family-name" required minlength="2" maxlength="60" value="${texto(apellido)}">` })}
  </div>`;
}

function CasillasRegistro() {
  const enlace = (pagina, nombre) => `<a class="enlace" href="${pagina}" target="_blank" rel="noopener">${nombre}</a>`;
  return `<div>
    ${Casilla({ nombre: "mayor", etiqueta: "Soy mayor de 18 años.", requerida: true })}
    ${Casilla({ nombre: "terminos", etiqueta: `Acepto los ${enlace("terminos.html", "términos y condiciones")}.`, requerida: true })}
    ${Casilla({ nombre: "privacidad", etiqueta: `Acepto la ${enlace("privacidad.html", "política de privacidad")}.`, requerida: true })}
  </div>`;
}

function leerRegistro(formulario) {
  const datos = new FormData(formulario);
  return {
    nombre: datos.get("nombre").trim(),
    apellido: datos.get("apellido").trim(),
    zona: datos.get("zona"),
    mayor_de_edad: datos.has("mayor"),
  };
}

// Los nombres con espacios de más no pasan. Devuelve true si está todo bien.
function validarCuenta(formulario) {
  [...formulario.elements].forEach((control) => {
    if (!control.matches("input:not([type=checkbox], [type=password]), textarea")) return;
    const corto = control.required && control.value.trim().length < Math.max(control.minLength, 1);
    control.setCustomValidity(corto ? "Completá este campo." : (control.matches("[data-publico]") ? datoPersonal(control.value) : ""));
  });
  return formulario.reportValidity();
}

function mostrarErrorEn(contenedor, mensaje) {
  const error = contenedor.querySelector(".error-formulario");
  error.textContent = mensaje;
  error.hidden = !mensaje;
}

// Conecta un formulario: valida, evita envíos dobles y muestra los errores.
function alEnviar(id, accion) {
  const formulario = document.getElementById(id);
  const boton = formulario.querySelector('[type="submit"]');
  formulario.addEventListener("input", () => {
    [...formulario.elements].forEach((control) => control.setCustomValidity?.(""));
    mostrarErrorEn(formulario, "");
  });
  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (boton.disabled || !validarCuenta(formulario)) return;
    boton.disabled = true;
    mostrarErrorEn(formulario, "");
    try {
      await accion(new FormData(formulario), formulario);
    } catch (error) {
      mostrarErrorEn(formulario, error.message);
    } finally {
      boton.disabled = false;
    }
  });
}

document.addEventListener("change", ({ target }) => {
  if (target.dataset.mostrar) document.getElementById(target.dataset.mostrar).type = target.checked ? "text" : "password";
});
document.querySelectorAll("[data-icono]").forEach((lugar) => { lugar.innerHTML = Icono(lugar.dataset.icono); });
