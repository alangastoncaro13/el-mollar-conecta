// Conexión con Supabase. Estos dos datos son públicos: la protección está en
// los permisos de la base de datos (supabase/migrations).
//
// clave: SOLO la "publishable key" (empieza con sb_publishable_). Nunca pongas
// acá la "secret key" ni la "service_role": dan acceso a todo.
//
// Con url o clave vacías, el sitio funciona sin cuentas. Si cambia la url, hay que
// cambiarla también en la política de contenido (CSP) de cada página.

const SUPABASE = {
  url: "https://izitkcaqguolexbjskbm.supabase.co",
  clave: "sb_publishable_XyNXQadW2YDK2qVot2poAQ_4ELaXzFH",
};

// false: la página avisa que el registro está cerrado y no muestra el formulario.
// Lo que de verdad impide crear cuentas es el ajuste de Supabase. Para abrirlo hay
// que cambiar los dos (docs/administracion.md).
const REGISTRO_ABIERTO = false;

// Mientras dure la prueba piloto, el sitio lo aclara en el inicio y al ingresar.
const EN_PRUEBA = true;

// Correo público de la administración, para contacto.html. Vacío: no se muestra.
const CORREO_CONTACTO = "";

// Versión publicada de terminos.html y privacidad.html. Si cambian, hay que
// sumar la misma versión en la tabla documentos_legales.
const VERSION_DOCUMENTOS = { terminos: "2026-12-24", privacidad: "2026-12-24" };

// Opciones de "Barrio o zona". No incluyas direcciones.
const ZONAS = ["El Mollar", "Cerrillos", "Otra localidad"];
