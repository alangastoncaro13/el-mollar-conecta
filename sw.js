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
const VERSION = "78a73d7917bb";
const ARCHIVOS = {
  "actividades.html": "2e27714b1d0f",
  "admin.html": "5e6c00afddcc",
  "assets/favicon.svg": "d60e7e9f20b4",
  "assets/fuentes/inter.woff2": "7607354f1c7c",
  "assets/fuentes/source-serif-4.woff2": "f018e93afd78",
  "assets/iconos/icono-192.png": "767c316add1b",
  "assets/logo.svg": "e3345a7e18bb",
  "ayuda.html": "072d2b6d6a79",
  "clasificados.html": "b5af77b9150a",
  "contacto.html": "760257105124",
  "css/actividades.css": "8564d5676c5d",
  "css/ayuda.css": "324a3b322a25",
  "css/clasificados.css": "5ee7681ace0a",
  "css/components.css": "1dbe9ad99184",
  "css/cuenta.css": "eaae496608af",
  "css/directorio.css": "6691381f28a5",
  "css/explorar.css": "75077dcd78e0",
  "css/fuentes.css": "9cbb484f2a59",
  "css/panel.css": "65caecd44c35",
  "css/styles.css": "fcc1095b82f8",
  "css/variables.css": "38eabe822c83",
  "css/viajes.css": "dea0909e126e",
  "cuenta.html": "001e20c1cfa7",
  "emprendimiento.html": "ab75cb4af92a",
  "emprendimientos.html": "27c3ca4cd73e",
  "explorar.html": "04c01524debb",
  "guia.html": "59ecb7f13078",
  "index.html": "89e05ca4a8bb",
  "instalar.html": "a9dc383614e8",
  "js/acceso.js": "003837a85c52",
  "js/actividades-componentes.js": "6ce09dcef5eb",
  "js/actividades-datos.js": "332d7b2f92d4",
  "js/actividades-formulario.js": "2ab6900350e3",
  "js/actividades-logica.js": "e63cc3e2680e",
  "js/actividades-pagina.js": "0b96306614c0",
  "js/actividades-repositorio.js": "cd8680efc56a",
  "js/admin-componentes.js": "fa1026ed1278",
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
  "js/components.js": "316274dfc57a",
  "js/comun.js": "a33232f13d26",
  "js/comunidad.js": "974c5e409193",
  "js/conexion.js": "df9bab87d565",
  "js/config.js": "d6f6aa52bc56",
  "js/coordinacion.js": "da2b103b8749",
  "js/cuenta-formularios.js": "4d22adacffcc",
  "js/cuenta-pagina.js": "60861b660bfe",
  "js/cuenta-servicio.js": "1e2e16a50d66",
  "js/data.js": "b18c3098cf6b",
  "js/directorio.js": "69c32f720106",
  "js/emprendimientos.js": "0e08be6fe371",
  "js/externo/supabase-2.121.0.js": "4ec3b7e87b1e",
  "js/icons.js": "d7b083046b5e",
  "js/main.js": "4cf737106934",
  "js/pagina-actividad.js": "2c91f0189e92",
  "js/pagina-contacto.js": "a4e9b18a2553",
  "js/pagina-documento.js": "4933c043c127",
  "js/pagina-emprendimiento.js": "6f79d37fab22",
  "js/pagina-emprendimientos.js": "ac2b8749cb11",
  "js/pagina-explorar.js": "24b7c49d7bbf",
  "js/pagina-mensajes.js": "164c8196f93a",
  "js/pagina-notificaciones.js": "1352f7b35673",
  "js/pagina-publicaciones.js": "e454b523158d",
  "js/pagina-publicar.js": "377d777c9ad9",
  "js/perfil-componentes.js": "b5f8e0cfc6bd",
  "js/perfil-pagina.js": "691e36773263",
  "js/publicaciones.js": "b06efa0f62c1",
  "js/resultados.js": "42e49b4e60a5",
  "js/sesion.js": "897f9a820ee1",
  "js/viajes-componentes.js": "350ea350d75a",
  "js/viajes-datos.js": "99a5b8353476",
  "js/viajes-formularios.js": "450b26c3331a",
  "js/viajes-logica.js": "d13f1788db26",
  "js/viajes-pagina.js": "85855e1e60f4",
  "js/viajes-repositorio.js": "06b1586b0bf6",
  "manifest.webmanifest": "dd0e44d8ee34",
  "mensajes.html": "3e581e240c79",
  "mi-actividad.html": "dd4e04283123",
  "notificaciones.html": "f6d426eab1dc",
  "perfil.html": "45cbc23197ca",
  "privacidad.html": "3011a5242be4",
  "publicaciones.html": "5ac3b1cc723c",
  "publicar-emprendimiento.html": "15375c518c11",
  "sin-conexion.html": "d6bcc7a657f4",
  "terminos.html": "0df86dae1c61",
  "viajes.html": "791d657941f5",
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
