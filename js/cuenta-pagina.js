// Arma cuenta.html: ingresar, crear, usar una invitación, confirmar el correo y recuperar la contraseña.

const TITULOS_CUENTA = {
  ingresar: "Ingresar",
  crear: "Crear cuenta",
  invitacion: "Tu invitación",
  correo: "Revisá tu correo",
  recuperar: "Recuperar contraseña",
  "nueva-contrasena": "Contraseña nueva",
  "no-disponible": "Cuentas",
};
const parametros = new URLSearchParams(location.search);
const volver = direccionInterna(parametros.get("volver"));
// Después de crear la cuenta o pedir la recuperación: { correo, reenviar, mensaje }.
let envio = null;
let puedeCambiar = false;
// cuenta.html#invitacion=codigo. Va después del "#" para que no llegue a ningún servidor
// al abrir la página.
const [, invitacion = ""] = location.hash.match(/^#invitacion=(.*)$/) || [];

mostrar("campos-ingresar", CampoCorreo("ingresar-correo") + CampoContrasena({ id: "ingresar-contrasena" }));
mostrar("campos-crear", CamposNombre("crear") + CampoCorreo("crear-correo")
  + CampoContrasena({ id: "crear-contrasena", nueva: true }) + CampoZona("crear-zona") + CasillasRegistro());
mostrar("campos-invitacion", CamposNombre("invitacion") + CampoCorreo("invitacion-correo")
  + CampoCorreo("invitacion-correo-2", { nombre: "correo_repetido", etiqueta: "Repetí tu correo" })
  + CampoContrasena({ id: "invitacion-contrasena", nueva: true }) + CampoZona("invitacion-zona") + CasillasRegistro());
mostrar("campos-recuperar", CampoCorreo("recuperar-correo"));
mostrar("campos-nueva", CampoContrasena({ id: "nueva-contrasena", etiqueta: "Contraseña nueva", nueva: true }));
document.getElementById("nota-cerrado").hidden = REGISTRO_ABIERTO;
document.getElementById("form-crear").hidden = !REGISTRO_ABIERTO;

function mostrarVista(alNavegar) {
  const [pedida] = location.hash.slice(1).split("=");
  let vista = Object.hasOwn(TITULOS_CUENTA, pedida) ? pedida : "ingresar";
  if (vista === "correo" && !envio) vista = "ingresar";
  if (vista === "nueva-contrasena" && !puedeCambiar) vista = "recuperar";
  if (!Cuenta.disponible) vista = "no-disponible";

  if (vista === "correo") document.getElementById("texto-correo").textContent = envio.mensaje;
  document.getElementById("cargando").hidden = true;
  document.querySelectorAll("[data-vista]").forEach((seccion) => { seccion.hidden = seccion.dataset.vista !== vista; });
  document.title = `${TITULOS_CUENTA[vista]} | El Mollar Conecta`;
  if (alNavegar) {
    const titulo = document.querySelector(`[data-vista="${vista}"] h1`);
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function irA(vista) {
  if (location.hash === `#${vista}`) mostrarVista(true);
  else location.hash = vista;
}

alEnviar("form-ingresar", async (datos) => {
  const correo = datos.get("correo").trim();
  try {
    await Cuenta.ingresar(correo, datos.get("contrasena"));
  } catch (error) {
    if (error.code !== "email_not_confirmed") throw error;
    prepararConfirmacion(correo);
    irA("correo");
    return;
  }
  location.replace(volver);
});

function prepararConfirmacion(correo) {
  envio = {
    mensaje: `Si la dirección ${correo} no tenía una cuenta confirmada, te enviamos un enlace para activarla. Abrilo y listo.`,
    reenviar: () => Cuenta.reenviarConfirmacion(correo, volver),
  };
}

alEnviar("form-crear", async (datos, formulario) => {
  const correo = datos.get("correo").trim();
  await Cuenta.registrar({ correo, contrasena: datos.get("contrasena"), volver, ...leerRegistro(formulario) });
  formulario.reset();
  prepararConfirmacion(correo);
  irA("correo");
});

// La invitación se muestra primero: puede haber vencido.
async function mostrarInvitacion(usuario) {
  const bajada = document.getElementById("texto-invitacion");
  mostrarVista(false);
  if (usuario) {
    bajada.textContent = "En este dispositivo ya hay una cuenta abierta. La invitación es para crear una nueva.";
    document.getElementById("salir-invitacion").hidden = false;
    return;
  }
  try {
    const { emprendimiento } = await Cuenta.usarInvitacion(invitacion);
    bajada.textContent = emprendimiento
      ? `Creá tu cuenta para quedar a cargo de "${emprendimiento}". Después revisás su ficha y corregís lo que haga falta. Es gratis.`
      : "Creá tu cuenta para participar en la comunidad de El Mollar. Es gratis.";
    document.getElementById("form-invitacion").hidden = false;
  } catch (error) {
    bajada.textContent = error.message;
  }
}

alEnviar("form-invitacion", async (datos, formulario) => {
  const correo = datos.get("correo").trim();
  if (correo.toLowerCase() !== datos.get("correo_repetido").trim().toLowerCase()) throw new Error("Los dos correos no coinciden. Revisalos: con ese correo vas a ingresar.");
  const contrasena = datos.get("contrasena");
  const { emprendimiento_id: emprendimiento } = await Cuenta.usarInvitacion(invitacion, { correo, contrasena, registro: { ...leerRegistro(formulario), ...VERSION_DOCUMENTOS } });
  await Cuenta.ingresar(correo, contrasena);
  location.replace(emprendimiento ? `publicar-emprendimiento.html?id=${encodeURIComponent(emprendimiento)}` : "perfil.html?listo=cuenta");
});

document.getElementById("salir-invitacion").addEventListener("click", async ({ currentTarget }) => {
  currentTarget.disabled = true;
  await Cuenta.salir();
  location.reload();
});

alEnviar("form-recuperar", async (datos) => {
  const correo = datos.get("correo").trim();
  await Cuenta.pedirRecuperacion(correo);
  envio = {
    mensaje: `Si ${correo} tiene una cuenta, te enviamos un enlace para elegir otra contraseña.`,
    reenviar: () => Cuenta.pedirRecuperacion(correo),
  };
  irA("correo");
});

alEnviar("form-nueva", async (datos) => {
  await Cuenta.definirContrasena(datos.get("contrasena"));
  location.replace("perfil.html?listo=contrasena");
});

document.getElementById("reenviar").addEventListener("click", async ({ currentTarget }) => {
  const seccion = currentTarget.closest("section");
  currentTarget.disabled = true;
  mostrarErrorEn(seccion, "");
  try {
    await envio.reenviar();
    mostrarAviso("Listo, revisá tu correo");
  } catch (error) {
    mostrarErrorEn(seccion, error.message);
  }
  currentTarget.disabled = false;
});

async function iniciar() {
  if (!Cuenta.disponible) {
    document.getElementById("motivo-no-disponible").textContent = cuentasActivas()
      ? "No se pudo cargar el servicio de cuentas. Revisá tu conexión y recargá la página."
      : "Todavía estamos preparando el registro. Mientras tanto, podés explorar todas las herramientas.";
    mostrarVista(false);
    return;
  }

  const paso = parametros.get("paso");
  const usuario = await Cuenta.usuario().catch(() => null);

  if (ENLACE_CORREO.error) {
    const recuperar = paso === "nueva-contrasena";
    history.replaceState(null, "", recuperar ? "#recuperar" : "#ingresar");
    mostrarVista(false);
    mostrarErrorEn(document.getElementById(recuperar ? "form-recuperar" : "form-ingresar"), recuperar
      ? "El enlace venció o ya se usó. Pedí uno nuevo."
      : "El enlace venció o ya se usó. Si ya confirmaste tu correo, ingresá. Si no, al ingresar te ofrecemos enviarte otro.");
    return;
  }
  if (invitacion) {
    await mostrarInvitacion(usuario);
    return;
  }
  if (usuario && paso === "nueva-contrasena") {
    puedeCambiar = true;
    history.replaceState(null, "", "#nueva-contrasena");
  } else if (usuario) {
    location.replace(paso === "confirmado" && volver === "perfil.html" ? "perfil.html?listo=correo" : volver);
    return;
  }
  mostrarVista(false);
}

window.addEventListener("hashchange", () => mostrarVista(true));
iniciar();
