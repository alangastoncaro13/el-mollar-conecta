// Único cliente de Supabase. Lo usan todas las páginas que leen o guardan datos.
//
// La página solo pide: quién puede hacer qué lo decide la base de datos
// (supabase/migrations).

// Lo que trae un enlace del correo. Se lee antes de crear el cliente, que lo
// borra de la dirección.
const ENLACE_CORREO = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));

const Conexion = (() => {
  const nuevoCliente = (extra) => window.supabase.createClient(SUPABASE.url, SUPABASE.clave, {
    auth: { storageKey: CLAVE_SESION, flowType: "implicit", ...extra },
  });
  // Los enlaces del correo llegan solo a cuenta.html: en las demás páginas no se
  // acepta una sesión escrita en la dirección.
  const cliente = cuentasActivas() && window.supabase
    ? nuevoCliente({ detectSessionInUrl: location.pathname.endsWith("/cuenta.html") })
    : null;

  const SIN_CONEXION = "No pudimos conectarnos. Revisá tu conexión y probá otra vez.";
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
    PGRST301: "Tu sesión venció. Volvé a ingresar.",
    PGRST303: "Tu sesión venció. Volvé a ingresar.",
  };

  function mensajeDe(error) {
    if (MENSAJES[error.code]) return MENSAJES[error.code];
    // Los que escribe la base de datos ya están en español.
    if (["P0001", "P0002", "42501", "23514", "23505"].includes(error.code) && !/violates|denied/.test(error.message)) return error.message;
    if (["23514", "23502", "23503", "22P02", "22007", "22008", "22003"].includes(error.code)) return "Revisá los datos: hay uno que no se puede guardar.";
    if (error.code === "42501") return "Tu sesión venció o no tenés permiso para hacer esto. Probá volver a ingresar.";
    if (error.name === "AuthRetryableFetchError" || /fetch|network/i.test(error.message)) return SIN_CONEXION;
    return "Algo salió mal. Probá otra vez.";
  }

  // Devuelve los datos o lanza un error con un mensaje para mostrar.
  async function pedir(consulta) {
    const { data, error } = await consulta;
    if (!error) return data;
    console.error(error);
    throw Object.assign(new Error(mensajeDe(error)), { code: error.code });
  }

  return {
    cliente,
    nuevoCliente,
    mensajeDe,
    pedir,

    // Llama a una función de la base de datos.
    async llamar(funcion, datos) {
      if (!cliente) throw new Error(SIN_CONEXION);
      return pedir(cliente.rpc(funcion, datos));
    },

    tabla(nombre) {
      if (!cliente) throw new Error(SIN_CONEXION);
      return cliente.from(nombre);
    },

    async idUsuario() {
      const { data: { session } } = await cliente.auth.getSession();
      return session?.user.id || "";
    },
  };
})();
