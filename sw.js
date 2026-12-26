// Service worker: guarda los archivos del sitio para que abra rápido y, sin
// conexión, muestra un aviso.
//
// Guarda SOLO los archivos de la lista, que son públicos e iguales para todos.
// Nunca publicaciones, mensajes, perfiles, sesiones ni fotos: todo eso va
// directo a la red y no pasa por acá.
//
// La lista la escribe "node pruebas/version.mjs". Hay que correrlo después de
// cambiar cualquier archivo del sitio; si no, las pruebas avisan.

// <lista>
const VERSION = "9a8765c53d42";
const ARCHIVOS = {
  "actividades.html": "3167ed659c26",
  "admin.html": "1ac98ab3bd9e",
  "assets/favicon.svg": "0d48467b3187",
  "assets/fuentes/manrope.woff2": "8f0d4877beac",
  "assets/hojas.svg": "ef0353c8f7bd",
  "assets/iconos/icono-192.png": "88b2b6989f9b",
  "assets/logo.svg": "0e9689cf6fb8",
  "ayuda.html": "78de7f10416b",
  "clasificados.html": "5c4273c1e14b",
  "contacto.html": "63016f05a051",
  "css/actividades.css": "27268e8f8c21",
  "css/ayuda.css": "974c9e503524",
  "css/clasificados.css": "2e8dc9cc1811",
  "css/components.css": "9d4c85f7809e",
  "css/cuenta.css": "0168ee3c8cd1",
  "css/directorio.css": "25ad6dc86e16",
  "css/explorar.css": "445f900d283a",
  "css/fuentes.css": "7b0a9bfaf542",
  "css/panel.css": "e691d2d57204",
  "css/styles.css": "82eaec11f15f",
  "css/variables.css": "d1e7c64f21c6",
  "css/viajes.css": "41280131300f",
  "cuenta.html": "92b3da043e31",
  "emprendimiento.html": "4f9996e6192f",
  "emprendimientos.html": "93b2e19741f2",
  "explorar.html": "24b95227ad9f",
  "guia.html": "669a531fcebe",
  "index.html": "7a2de7ebbef1",
  "instalar.html": "579bc6380db5",
  "js/acceso.js": "003837a85c52",
  "js/actividades-componentes.js": "6ce09dcef5eb",
  "js/actividades-datos.js": "332d7b2f92d4",
  "js/actividades-formulario.js": "2ab6900350e3",
  "js/actividades-logica.js": "e63cc3e2680e",
  "js/actividades-pagina.js": "0b96306614c0",
  "js/actividades-repositorio.js": "cd8680efc56a",
  "js/admin-componentes.js": "bfadc90d6ead",
  "js/admin-pagina.js": "95533a25de20",
  "js/aplicacion.js": "31b353b1b964",
  "js/ayuda-componentes.js": "8ae6b1cf1829",
  "js/ayuda-datos.js": "913c386efa95",
  "js/ayuda-formularios.js": "971a49da0924",
  "js/ayuda-logica.js": "0917604ea215",
  "js/ayuda-pagina.js": "3588d21764ff",
  "js/ayuda-repositorio.js": "924d8a8c34eb",
  "js/clasificados-componentes.js": "58cde90d7319",
  "js/clasificados-datos.js": "a66c0504310f",
  "js/clasificados-formulario.js": "1b094b46157d",
  "js/clasificados-logica.js": "0688be552342",
  "js/clasificados-pagina.js": "c6461ac10955",
  "js/clasificados-repositorio.js": "9f9a1d7b5b43",
  "js/componentes-directorio.js": "1266a306cf1f",
  "js/components.js": "814532bd00b4",
  "js/comun.js": "fb6f7c7342fc",
  "js/comunidad.js": "974c5e409193",
  "js/conexion.js": "df9bab87d565",
  "js/config.js": "d6f6aa52bc56",
  "js/coordinacion.js": "da2b103b8749",
  "js/cuenta-formularios.js": "4d22adacffcc",
  "js/cuenta-pagina.js": "60861b660bfe",
  "js/cuenta-servicio.js": "1e2e16a50d66",
  "js/data.js": "f064b2ca5d6f",
  "js/directorio.js": "29cb5f71630d",
  "js/emprendimientos.js": "8c94fffdec6a",
  "js/externo/supabase-2.121.0.js": "4ec3b7e87b1e",
  "js/icons.js": "e26875de4294",
  "js/main.js": "64319ffe0947",
  "js/pagina-actividad.js": "2c91f0189e92",
  "js/pagina-contacto.js": "a4e9b18a2553",
  "js/pagina-documento.js": "4933c043c127",
  "js/pagina-emprendimiento.js": "6f79d37fab22",
  "js/pagina-emprendimientos.js": "ac2b8749cb11",
  "js/pagina-explorar.js": "10a6333855f2",
  "js/pagina-mensajes.js": "164c8196f93a",
  "js/pagina-notificaciones.js": "1352f7b35673",
  "js/pagina-publicaciones.js": "e454b523158d",
  "js/pagina-publicar.js": "377d777c9ad9",
  "js/perfil-componentes.js": "b5f8e0cfc6bd",
  "js/perfil-pagina.js": "46c7dcd8af76",
  "js/publicaciones.js": "b06efa0f62c1",
  "js/resultados.js": "42e49b4e60a5",
  "js/sesion.js": "897f9a820ee1",
  "js/viajes-componentes.js": "350ea350d75a",
  "js/viajes-datos.js": "99a5b8353476",
  "js/viajes-formularios.js": "450b26c3331a",
  "js/viajes-logica.js": "d13f1788db26",
  "js/viajes-pagina.js": "85855e1e60f4",
  "js/viajes-repositorio.js": "06b1586b0bf6",
  "manifest.webmanifest": "206d6b66efba",
  "mensajes.html": "fb0a0916d888",
  "mi-actividad.html": "d6dfc462c962",
  "notificaciones.html": "da15472b94eb",
  "perfil.html": "8619bf9196fd",
  "privacidad.html": "8037ce22b57e",
  "publicaciones.html": "6c1169b4e0fa",
  "publicar-emprendimiento.html": "a2a43a2e8354",
  "sin-conexion.html": "809901cf781c",
  "terminos.html": "021716671d45",
  "viajes.html": "397112c2e153",
};
// </lista>

const DEPOSITO = `mollar-${VERSION}`;
const SIN_CONEXION = "sin-conexion.html";
// Páginas de solo texto: sirven igual sin conexión.
const SE_LEEN_SIN_CONEXION = ["terminos.html", "privacidad.html", "instalar.html", SIN_CONEXION];

const enElSitio = (ruta) => new URL(ruta, self.registration.scope).href;
const claveDe = (ruta) => enElSitio(`${ruta}?v=${ARCHIVOS[ruta]}`);

// Lo que no cambió se copia de la versión anterior y no se vuelve a bajar. Si un
// archivo no es el esperado (una publicación a medio terminar), no se instala
// nada y se reintenta en la próxima visita.
async function guardar(deposito, ruta) {
  const clave = claveDe(ruta);
  const anterior = await caches.match(clave);
  if (anterior) return deposito.put(clave, anterior);
  const respuesta = await fetch(enElSitio(ruta), { cache: "no-cache", credentials: "omit" });
  if (!respuesta.ok) throw new Error(`${ruta}: ${respuesta.status}`);
  const resumen = await crypto.subtle.digest("SHA-256", await respuesta.clone().arrayBuffer());
  const huella = [...new Uint8Array(resumen)].slice(0, 6).map((byte) => byte.toString(16).padStart(2, "0")).join("");
  if (huella !== ARCHIVOS[ruta]) throw new Error(`${ruta}: no coincide con la versión`);
  return deposito.put(clave, respuesta);
}

self.addEventListener("install", (evento) => {
  evento.waitUntil(caches.open(DEPOSITO).then((deposito) => Promise.all(Object.keys(ARCHIVOS).map((ruta) => guardar(deposito, ruta)))));
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(caches.keys()
    .then((nombres) => Promise.all(nombres.filter((nombre) => nombre.startsWith("mollar-") && nombre !== DEPOSITO).map((nombre) => caches.delete(nombre))))
    .then(() => self.clients.claim()));
});

// La versión nueva espera a que la persona toque "Actualizar" (js/aplicacion.js)
// o a que cierre el sitio: así no se pierde un formulario a medio escribir.
self.addEventListener("message", ({ data }) => { if (data === "actualizar") self.skipWaiting(); });

async function responder(pedido, ruta) {
  const abrePagina = pedido.mode === "navigate";
  const pagina = abrePagina && !self.navigator.onLine && !SE_LEEN_SIN_CONEXION.includes(ruta) ? SIN_CONEXION : ruta;
  const deposito = await caches.open(DEPOSITO);
  const guardada = ARCHIVOS[pagina] && await deposito.match(claveDe(pagina));
  if (guardada) return guardada;
  try {
    return await fetch(pedido);
  } catch (error) {
    const aviso = abrePagina && await deposito.match(claveDe(SIN_CONEXION));
    if (aviso) return aviso;
    throw error;
  }
}

self.addEventListener("fetch", (evento) => {
  const { request: pedido } = evento;
  const { origin, pathname } = new URL(pedido.url);
  const { origin: propio, pathname: base } = new URL(self.registration.scope);
  if (pedido.method !== "GET" || origin !== propio || !pathname.startsWith(base)) return;
  const ruta = pathname.slice(base.length) || "index.html";
  if (ARCHIVOS[ruta] || pedido.mode === "navigate") evento.respondWith(responder(pedido, ruta));
});
