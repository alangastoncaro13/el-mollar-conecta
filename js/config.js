// Conexión con Supabase. Estos dos datos son públicos: la protección está en
// los permisos de la base de datos (supabase/migrations).
//
// clave: SOLO la "publishable key" (empieza con sb_publishable_). Nunca pongas
// acá la "secret key" ni la "service_role": dan acceso a todo.
//
// Con url o clave vacías, el sitio funciona sin cuentas.

const SUPABASE = {
  url: "https://izitkcaqguolexbjskbm.supabase.co",
  clave: "sb_publishable_XyNXQadW2YDK2qVot2poAQ_4ELaXzFH",
};

// false: el registro avisa que está en prueba. Pasalo a true cuando los correos
// salgan con un servicio propio (docs/cuentas-y-seguridad.md).
const REGISTRO_ABIERTO = false;

// Versión publicada de terminos.html y privacidad.html. Si cambian, hay que
// sumar la misma versión en la tabla documentos_legales.
const VERSION_DOCUMENTOS = { terminos: "2026-12-24", privacidad: "2026-12-24" };

// Opciones de "Barrio o zona". No incluyas direcciones.
const ZONAS = ["El Mollar", "Cerrillos", "Otra localidad"];
