// Cuentas, perfiles y fotos de perfil, sobre js/conexion.js. Lo usan cuenta.html y
// perfil.html. Las contraseñas van directo a Supabase Auth y no se guardan.

const Cuenta = (() => {
  const { cliente, pedir, mensajeDe } = Conexion;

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

  // Borra los archivos de la cuenta en un depósito, salvo el que se indique.
  async function borrarArchivos(deposito, id, conservar = "") {
    const archivos = await pedir(cliente.storage.from(deposito).list(id, { limit: 1000 }));
    const rutas = archivos.map(({ name }) => `${id}/${name}`).filter((ruta) => ruta !== conservar);
    if (rutas.length) await pedir(cliente.storage.from(deposito).remove(rutas));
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

    // Sin los datos de la cuenta, solo dice de qué es la invitación.
    async usarInvitacion(codigo, cuenta) {
      const { data, error } = await cliente.functions.invoke("aceptar-invitacion", { body: { codigo, ...cuenta } });
      if (!error) return data;
      const respuesta = await error.context?.json?.().catch(() => null);
      throw new Error(respuesta?.error || mensajeDe({ message: "fetch" }));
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
      const [perfil, privados, preferencias, rol, aceptaciones, correoComprobado] = await Promise.all([
        pedir(cliente.from("perfiles").select("*").maybeSingle()),
        pedir(cliente.from("datos_privados").select("*").maybeSingle()),
        pedir(cliente.from("preferencias_privacidad").select("*").maybeSingle()),
        pedir(cliente.from("roles_usuario").select("rol, permisos").maybeSingle()),
        pedir(cliente.from("aceptaciones").select("documento, version, aceptado_en")),
        pedir(cliente.rpc("mi_correo_comprobado")),
      ]);
      if (!perfil) return null;
      return { ...perfil, direccionFoto: await enlaceDeFoto(perfil.foto), privados, preferencias, rol, aceptaciones, correoComprobado };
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
        await borrarArchivos("avatares", id);
        return;
      }
      const ruta = `${id}/${crypto.randomUUID()}.${archivo.type === "image/webp" ? "webp" : "jpg"}`;
      await pedir(cliente.storage.from("avatares").upload(ruta, archivo, { contentType: archivo.type }));
      await pedir(cliente.from("perfiles").update({ foto: ruta }).eq("id", id).select("id").single());
      await borrarArchivos("avatares", id, ruta);
    },

    // Lo que ve otra persona, pedido como la vería ella: con cuenta o sin cuenta.
    async vistaDeOtros(id, conCuenta) {
      const con = conCuenta ? cliente : Conexion.nuevoCliente({
        storageKey: "mollar-visita", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false,
      });
      const [perfil] = await pedir(con.rpc("perfiles_visibles", { ids: [id] }));
      return { ...perfil, direccionFoto: await enlaceDeFoto(perfil.foto, con) };
    },

    // Termina sin error solo si la cuenta se borró de verdad en el servidor.
    async eliminar(id, correo, contrasena) {
      await this.ingresar(correo, contrasena);
      try {
        await pedir(cliente.rpc("eliminar_mi_cuenta"));
      } catch (error) {
        // El resto de las condiciones se cumple: recién ahí se borran las fotos.
        if (!/fotos/.test(error.message)) throw error;
        await pedir(cliente.from("perfiles").update({ foto: null }).eq("id", id));
        await borrarArchivos("avatares", id);
        await borrarArchivos("publicaciones", id);
        await pedir(cliente.rpc("eliminar_mi_cuenta"));
      }
      await cliente.auth.signOut({ scope: "local" });
    },
  };
})();
