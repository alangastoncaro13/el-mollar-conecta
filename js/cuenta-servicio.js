// Único acceso a Supabase: cuentas, perfiles y fotos. Lo usan cuenta.html y
// perfil.html. Las contraseñas van directo a Supabase Auth y no se guardan.

// Lo que trae un enlace del correo. Se lee antes de crear el cliente, que lo
// borra de la dirección.
const ENLACE_CORREO = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));

const Cuenta = (() => {
  const opciones = (extra) => ({
    auth: { storageKey: CLAVE_SESION, flowType: "implicit", ...extra },
  });
  const cliente = cuentasActivas() && window.supabase
    ? window.supabase.createClient(SUPABASE.url, SUPABASE.clave, opciones())
    : null;

  const MENSAJES = {
    invalid_credentials: "El correo o la contraseña no coinciden.",
    email_not_confirmed: "Falta confirmar tu correo. Buscá el mensaje que te enviamos.",
    email_address_not_authorized: "El registro todavía está en prueba y no puede enviar correos a esa dirección.",
    email_address_invalid: "Revisá el correo: no parece válido.",
    over_email_send_rate_limit: "Se enviaron muchos correos seguidos. Esperá un rato y probá otra vez.",
    over_request_rate_limit: "Hubo muchos intentos seguidos. Esperá unos minutos.",
    weak_password: "Elegí una contraseña más larga o menos común.",
    same_password: "La contraseña nueva tiene que ser distinta de la actual.",
    otp_expired: "El enlace venció o ya se usó. Pedí uno nuevo.",
    signup_disabled: "El registro está cerrado por ahora.",
    user_banned: "Esta cuenta está suspendida.",
    session_not_found: "Tu sesión se cerró. Volvé a ingresar.",
  };

  function mensajeDe(error) {
    if (MENSAJES[error.code]) return MENSAJES[error.code];
    // Los que escribe la base de datos ya están en español.
    if (["P0002", "42501", "23514", "23505"].includes(error.code) && !/violates|denied/.test(error.message)) return error.message;
    if (error.code === "23514") return "Revisá los datos: hay uno que no se puede guardar. No escribas teléfonos ni correos en los textos públicos.";
    if (error.name === "AuthRetryableFetchError" || /fetch/i.test(error.message)) return "No pudimos conectarnos. Revisá tu conexión y probá otra vez.";
    return "Algo salió mal. Probá otra vez.";
  }

  // Devuelve los datos o lanza un error con un mensaje para mostrar.
  async function pedir(consulta) {
    const { data, error } = await consulta;
    if (!error) return data;
    console.error(error);
    throw Object.assign(new Error(mensajeDe(error)), { code: error.code });
  }

  const pagina = (nombre) => new URL(nombre, location.href).href;

  async function usuario() {
    const { data: { session } } = await cliente.auth.getSession();
    if (!session) return null;
    // Le pregunta al servidor: una sesión cerrada en otro lado no sirve.
    const { data, error } = await cliente.auth.getUser();
    if (!error) return data.user;
    const sinRespuesta = error.name === "AuthRetryableFetchError" || error.status === 429 || error.status >= 500;
    if (sinRespuesta) throw new Error(mensajeDe(error));
    await cliente.auth.signOut({ scope: "local" });
    return null;
  }

  async function enlaceDeFoto(ruta, con = cliente) {
    if (!ruta) return "";
    const { data } = await con.storage.from("avatares").createSignedUrl(ruta, 3600);
    return data?.signedUrl || "";
  }

  // Borra las fotos de la cuenta, salvo la que se indique.
  async function borrarFotos(id, conservar = "") {
    const archivos = await pedir(cliente.storage.from("avatares").list(id));
    const rutas = archivos.map(({ name }) => `${id}/${name}`).filter((ruta) => ruta !== conservar);
    if (rutas.length) await pedir(cliente.storage.from("avatares").remove(rutas));
  }

  return {
    disponible: Boolean(cliente),
    usuario,

    registrar({ correo, contrasena, volver, ...registro }) {
      return pedir(cliente.auth.signUp({
        email: correo,
        password: contrasena,
        options: {
          data: { registro: { ...registro, ...VERSION_DOCUMENTOS } },
          emailRedirectTo: pagina(`cuenta.html?paso=confirmado&volver=${encodeURIComponent(volver)}`),
        },
      }));
    },

    reenviarConfirmacion(correo, volver) {
      return pedir(cliente.auth.resend({
        type: "signup",
        email: correo,
        options: { emailRedirectTo: pagina(`cuenta.html?paso=confirmado&volver=${encodeURIComponent(volver)}`) },
      }));
    },

    ingresar(correo, contrasena) {
      return pedir(cliente.auth.signInWithPassword({ email: correo, password: contrasena }));
    },

    pedirRecuperacion(correo) {
      return pedir(cliente.auth.resetPasswordForEmail(correo, { redirectTo: pagina("cuenta.html?paso=nueva-contrasena") }));
    },

    // Cambia la contraseña y cierra las sesiones de los demás dispositivos.
    async definirContrasena(nueva) {
      await pedir(cliente.auth.updateUser({ password: nueva }));
      await cliente.auth.signOut({ scope: "others" });
    },

    // alcance: "local" (este dispositivo) o "global" (todos).
    async salir(alcance = "local") {
      const { error } = await cliente.auth.signOut({ scope: alcance });
      if (error && alcance === "global") throw new Error(mensajeDe(error));
    },

    // null si la cuenta todavía no completó el registro.
    async perfil() {
      const [perfil, privados, preferencias, rol, aceptaciones] = await Promise.all([
        pedir(cliente.from("perfiles").select("*").maybeSingle()),
        pedir(cliente.from("datos_privados").select("*").maybeSingle()),
        pedir(cliente.from("preferencias_privacidad").select("*").maybeSingle()),
        pedir(cliente.from("roles_usuario").select("rol, permisos").maybeSingle()),
        pedir(cliente.from("aceptaciones").select("documento, version, aceptado_en")),
      ]);
      if (!perfil) return null;
      return { ...perfil, direccionFoto: await enlaceDeFoto(perfil.foto), privados, preferencias, rol, aceptaciones };
    },

    completarRegistro(datos) {
      return pedir(cliente.rpc("completar_registro", { datos: { ...datos, ...VERSION_DOCUMENTOS } }));
    },

    aceptarDocumentos() {
      return pedir(cliente.rpc("aceptar_documentos", VERSION_DOCUMENTOS));
    },

    async guardarPerfil(id, { nombre_visible, zona, presentacion, nombre, apellido, telefono }) {
      await pedir(cliente.from("datos_privados").update({ nombre, apellido, telefono }).eq("usuario_id", id).select("usuario_id").single());
      await pedir(cliente.from("perfiles").update({ nombre_visible, zona, presentacion }).eq("id", id).select("id").single());
    },

    guardarPreferencias(id, preferencias) {
      return pedir(cliente.from("preferencias_privacidad").update(preferencias).eq("usuario_id", id).select("usuario_id").single());
    },

    // archivo: un Blob ya reducido, o null para quitar la foto.
    async cambiarFoto(id, archivo) {
      if (!archivo) {
        await pedir(cliente.from("perfiles").update({ foto: null }).eq("id", id).select("id").single());
        await borrarFotos(id);
        return;
      }
      const ruta = `${id}/${crypto.randomUUID()}.${archivo.type === "image/webp" ? "webp" : "jpg"}`;
      await pedir(cliente.storage.from("avatares").upload(ruta, archivo, { contentType: archivo.type }));
      await pedir(cliente.from("perfiles").update({ foto: ruta }).eq("id", id).select("id").single());
      await borrarFotos(id, ruta);
    },

    // Lo que ve otra persona, pedido como la vería ella: con cuenta o sin cuenta.
    async vistaDeOtros(id, conCuenta) {
      const con = conCuenta ? cliente : window.supabase.createClient(SUPABASE.url, SUPABASE.clave, opciones({
        storageKey: "mollar-visita", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false,
      }));
      const [perfil] = await pedir(con.rpc("perfiles_visibles", { ids: [id] }));
      return { ...perfil, direccionFoto: await enlaceDeFoto(perfil.foto, con) };
    },

    // Termina sin error solo si la cuenta se borró de verdad en el servidor.
    async eliminar(id, correo, contrasena) {
      await this.ingresar(correo, contrasena);
      await pedir(cliente.from("perfiles").update({ foto: null }).eq("id", id));
      await borrarFotos(id);
      await pedir(cliente.rpc("eliminar_mi_cuenta"));
      await cliente.auth.signOut({ scope: "local" });
    },
  };
})();
