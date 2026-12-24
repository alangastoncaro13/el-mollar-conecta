// Arma perfil.html: panel personal, edición, privacidad y cierre de la cuenta.

const TITULOS_PERFIL = {
  resumen: "Mi perfil",
  emprendimientos: "Mis emprendimientos",
  editar: "Editar mis datos",
  privacidad: "Privacidad y seguridad",
  completar: "Completá tu registro",
  "no-disponible": "Mi perfil",
};
const LADO_FOTO = 512;
const MENSAJES_LISTO = { correo: "Correo confirmado. ¡Te damos la bienvenida!", contrasena: "Guardamos tu contraseña nueva" };
let usuario = null;
let perfil = null;

function salirA(direccion) {
  location.replace(direccion);
}

// Vuelve a pedir los datos y dibuja todo con lo que quedó guardado.
async function actualizar() {
  perfil = await Cuenta.perfil();
  if (!perfil) return;
  const suspension = await Conexion.pedir(Conexion.tabla("suspensiones").select("motivo, hasta").maybeSingle());
  mostrar("suspension", suspension ? Suspension(suspension) : "");
  mostrar("panel", Panel(perfil.rol.rol));
  actualizarContadores();
  mostrar("tarjeta-perfil", TarjetaPerfil(perfil, Boolean(usuario.email_confirmed_at)));
  mostrar("foto-actual", FotoPerfil(perfil));
  mostrar("campos-perfil", CamposPerfil(perfil));
  mostrar("campos-privacidad", CamposPrivacidad(perfil.preferencias));
  mostrar("aceptaciones", perfil.aceptaciones.map(Aceptacion).join(""));
  document.getElementById("quitar-foto").hidden = !perfil.foto;

  const aceptada = ([documento, version]) => perfil.aceptaciones.some((item) => item.documento === documento && item.version === version);
  mostrar("documentos-nuevos", Object.entries(VERSION_DOCUMENTOS).every(aceptada) ? "" : DocumentosNuevos());
}

async function mostrarVistasDeOtros() {
  const [conCuenta, sinCuenta] = await Promise.all([Cuenta.vistaDeOtros(usuario.id, true), Cuenta.vistaDeOtros(usuario.id, false)]);
  mostrar("vistas-de-otros", VistaDeOtros("Un vecino con cuenta", conCuenta) + VistaDeOtros("Alguien sin cuenta", sinCuenta));
}

function mostrarProblema(mensaje) {
  document.getElementById("motivo-no-disponible").textContent = mensaje;
  mostrarSeccion("no-disponible", false);
}

function mostrarSeccion(vista, alNavegar) {
  document.getElementById("cargando").hidden = true;
  document.querySelectorAll("[data-vista]").forEach((seccion) => { seccion.hidden = seccion.dataset.vista !== vista; });
  document.title = `${TITULOS_PERFIL[vista]} | El Mollar Conecta`;
  if (alNavegar) {
    const titulo = document.querySelector(`[data-vista="${vista}"] h1`);
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

async function mostrarVista(alNavegar) {
  if (!perfil) {
    mostrarSeccion("completar", alNavegar);
    return;
  }
  const pedida = location.hash.slice(1);
  const vista = ["emprendimientos", "editar", "privacidad"].includes(pedida) ? pedida : "resumen";
  mostrarSeccion(vista, alNavegar);
  if (vista === "emprendimientos") {
    try {
      const emprendimientos = await Conexion.llamar("mis_emprendimientos");
      mostrar("mis-emprendimientos", emprendimientos.map(MiEmprendimiento).join("") || "<li>Todavía no administrás ninguno.</li>");
    } catch (error) {
      mostrar("mis-emprendimientos", `<li>${texto(error.message)}</li>`);
    }
  }
  if (vista === "privacidad") {
    try {
      await mostrarVistasDeOtros();
    } catch (error) {
      mostrar("vistas-de-otros", `<p>${texto(error.message)}</p>`);
    }
  }
}

// Formularios

alEnviar("form-completar", async (datos, formulario) => {
  await Cuenta.completarRegistro(leerRegistro(formulario));
  await actualizar();
  mostrarVista(true);
});

alEnviar("form-perfil", async (datos) => {
  const valor = (campo) => datos.get(campo).trim();
  await Cuenta.guardarPerfil(usuario.id, {
    nombre_visible: valor("nombre_visible"),
    zona: valor("zona"),
    presentacion: valor("presentacion") || null,
    nombre: valor("nombre"),
    apellido: valor("apellido"),
    telefono: valor("telefono") || null,
  });
  await actualizar();
  location.hash = "resumen";
  mostrarAviso("Guardamos tus cambios");
});

alEnviar("form-privacidad", async (datos) => {
  const casillas = Object.keys(perfil.preferencias).filter((campo) => campo.startsWith("mostrar_"));
  await Cuenta.guardarPreferencias(usuario.id, {
    perfil_para: datos.get("perfil_para"),
    ...Object.fromEntries(casillas.map((campo) => [campo, datos.has(campo)])),
  });
  await actualizar();
  await mostrarVistasDeOtros();
  mostrarAviso("Guardamos tus preferencias");
});

alEnviar("form-contrasena", async (datos, formulario) => {
  await Cuenta.ingresar(usuario.email, datos.get("actual"));
  await Cuenta.definirContrasena(datos.get("contrasena"));
  formulario.reset();
  mostrarAviso("Guardamos tu contraseña nueva");
});

alEnviar("form-eliminar", async (datos) => {
  await Cuenta.eliminar(usuario.id, usuario.email, datos.get("actual"));
  document.getElementById("motivo-no-disponible").textContent = "Borramos tu cuenta, tu perfil, tus datos privados y todo lo que publicaste.";
  document.querySelector('[data-vista="no-disponible"] h1').textContent = "Eliminamos tu cuenta";
  mostrar("encabezado", Encabezado());
  mostrarSeccion("no-disponible", true);
});

// Foto: se recorta y se reduce en el navegador. Al redibujarla se pierden los
// metadatos del archivo, que pueden incluir la ubicación.
async function prepararFoto(archivo) {
  const imagen = await createImageBitmap(archivo).catch(() => { throw new Error("No pudimos leer esa imagen. Probá con otra."); });
  const lado = Math.min(imagen.width, imagen.height);
  const lienzo = document.createElement("canvas");
  lienzo.width = LADO_FOTO;
  lienzo.height = LADO_FOTO;
  const contexto = lienzo.getContext("2d");
  contexto.fillStyle = "#fff";
  contexto.fillRect(0, 0, LADO_FOTO, LADO_FOTO);
  contexto.drawImage(imagen, (imagen.width - lado) / 2, (imagen.height - lado) / 2, lado, lado, 0, 0, LADO_FOTO, LADO_FOTO);
  return new Promise((listo) => { lienzo.toBlob(listo, "image/jpeg", 0.85); });
}

async function cambiarFoto(preparar, mensaje) {
  const error = document.getElementById("error-foto");
  const controles = [document.getElementById("elegir-foto"), document.getElementById("quitar-foto")];
  error.hidden = true;
  controles.forEach((control) => { control.disabled = true; });
  try {
    await Cuenta.cambiarFoto(usuario.id, await preparar());
    // Solo cambia la foto: lo que se estaba escribiendo en el formulario queda.
    perfil = await Cuenta.perfil();
    mostrar("foto-actual", FotoPerfil(perfil));
    mostrar("tarjeta-perfil", TarjetaPerfil(perfil, Boolean(usuario.email_confirmed_at)));
    mostrarAviso(mensaje);
  } catch (problema) {
    error.textContent = problema.message;
    error.hidden = false;
  }
  controles.forEach((control) => { control.disabled = false; });
  controles[1].hidden = !perfil.foto;
}

document.getElementById("elegir-foto").addEventListener("change", ({ target }) => {
  const [archivo] = target.files;
  if (!archivo) return;
  cambiarFoto(() => {
    const problema = errorDeImagen(archivo);
    if (problema) throw new Error(problema);
    return prepararFoto(archivo);
  }, "Guardamos tu foto").finally(() => { target.value = ""; });
});
document.getElementById("quitar-foto").addEventListener("click", () => cambiarFoto(() => null, "Quitamos tu foto"));

document.addEventListener("click", async ({ target }) => {
  const salir = target.closest("[data-salir]");
  if (salir) {
    salir.disabled = true;
    try {
      await Cuenta.salir(salir.dataset.salir);
      salirA("./");
    } catch (error) {
      mostrarAviso(error.message);
      salir.disabled = false;
    }
  }
  if (target.id === "aceptar-documentos") {
    try {
      await Cuenta.aceptarDocumentos();
      await actualizar();
    } catch (error) {
      mostrarErrorEn(document.getElementById("documentos-nuevos"), error.message);
    }
  }
});

async function iniciar() {
  if (!Cuenta.disponible) {
    if (cuentasActivas()) mostrarProblema("No se pudo cargar el servicio de cuentas. Revisá tu conexión y recargá la página.");
    else salirA("cuenta.html");
    return;
  }
  try {
    usuario = await Cuenta.usuario();
    if (!usuario) {
      salirA(enlaceCuenta("ingresar", direccionActual()));
      return;
    }
    mostrar("campos-completar", CamposNombre("completar") + CampoZona("completar-zona") + CasillasRegistro());
    mostrar("campos-contrasena", CampoContrasena({ id: "contrasena-actual", nombre: "actual", etiqueta: "Contraseña actual" })
      + CampoContrasena({ id: "contrasena-nueva", etiqueta: "Contraseña nueva", nueva: true }));
    mostrar("campos-eliminar", CampoContrasena({ id: "eliminar-contrasena", nombre: "actual", etiqueta: "Escribí tu contraseña para confirmar" })
      + Casilla({ nombre: "entiendo", etiqueta: "Entiendo que no se puede deshacer.", requerida: true }));
    await actualizar();
    await mostrarVista(false);
  } catch (error) {
    mostrarProblema(error.message);
    return;
  }
  const listo = MENSAJES_LISTO[new URLSearchParams(location.search).get("listo")];
  if (listo) {
    history.replaceState(null, "", location.pathname + location.hash);
    mostrarAviso(listo);
  }
  window.addEventListener("hashchange", () => mostrarVista(true));
}
iniciar();
