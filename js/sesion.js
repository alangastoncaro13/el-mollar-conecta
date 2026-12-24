// Lo que todas las páginas necesitan saber de la sesión, sin cargar Supabase.
//
// Sirve solo para la interfaz: qué mostrar y a dónde llevar. No protege nada.
// Quien decide qué puede hacer cada cuenta es la base de datos.

const CLAVE_SESION = "mollar-sesion";

// Con ?demo se ven ejemplos inventados (js/demo.js) en lugar de las
// publicaciones reales. No necesita una cuenta.
const ES_DEMO = new URLSearchParams(location.search).has("demo");

function cuentasActivas() {
  return Boolean(SUPABASE.url && SUPABASE.clave);
}

function hayIngreso() {
  if (!cuentasActivas()) return false;
  try {
    return Boolean(JSON.parse(localStorage.getItem(CLAVE_SESION))?.user);
  } catch {
    return false;
  }
}

// Solo páginas de este sitio: un enlace armado no puede llevar a otro lugar.
function direccionInterna(valor) {
  return /^[a-z-]+\.html(?:[?#][^\s\\]*)?$/.test(valor || "") ? valor : "perfil.html";
}

function direccionActual() {
  return `${location.pathname.split("/").pop() || "index.html"}${location.search}${location.hash}`;
}

// vista: "ingresar" o "crear". Después de ingresar se vuelve a "volver".
function enlaceCuenta(vista, volver) {
  return `cuenta.html?volver=${encodeURIComponent(volver)}#${vista}`;
}
