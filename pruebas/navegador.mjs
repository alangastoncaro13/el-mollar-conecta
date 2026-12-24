// Lo que comparten los recorridos: el sitio, el navegador y las personas de prueba.

import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { after, before } from "node:test";
import { chromium } from "playwright";
import { API, BASE, CLAVE_SECRETA } from "./local.mjs";
import { servir } from "./servidor.mjs";

export const CELULAR = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
export const COMPUTADORA = { viewport: { width: 1280, height: 900 } };
export const CONTRASENA = "una-clave-de-prueba";

const SUPABASE_JS = await readFile(createRequire(import.meta.url).resolve("@supabase/supabase-js/dist/umd/supabase.js"));
const [, VERSION] = (await readFile(new URL("../js/config.js", import.meta.url), "utf8")).match(/terminos: "([\d-]+)"/);

let sitio;
let navegador;
before(async () => {
  sitio = await servir();
  navegador = await chromium.launch();
});
after(async () => {
  await navegador?.close();
  sitio?.cerrar();
});

export const direccion = (pagina = "") => sitio.direccion + pagina;

// Un dispositivo: su propia sesión y su propio almacenamiento. "errores" junta
// lo que no debería pasar; cada recorrido comprueba que quede vacío.
export async function dispositivo(tipo = CELULAR) {
  const contexto = await navegador.newContext({ ...tipo, locale: "es-AR", timezoneId: "America/Argentina/Salta", permissions: ["clipboard-read", "clipboard-write"] });
  contexto.setDefaultTimeout(10000);
  const errores = [];
  // Las pruebas no dependen de internet. supabase-js es la versión publicada: si
  // no lo fuera, la comprobación de integridad de la página la rechazaría.
  await contexto.route((url) => !["127.0.0.1", "localhost"].includes(url.hostname), (ruta) => {
    const url = ruta.request().url();
    if (url.startsWith("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@")) {
      return ruta.fulfill({ body: SUPABASE_JS, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" } });
    }
    if (url.startsWith("https://fonts.googleapis.com/")) return ruta.fulfill({ body: "", contentType: "text/css" });
    if (url.startsWith("https://images.unsplash.com/")) return ruta.fulfill({ body: "<svg xmlns='http://www.w3.org/2000/svg'/>", contentType: "image/svg+xml" });
    errores.push(`Pedido inesperado: ${url}`);
    return ruta.abort();
  });
  const pagina = await contexto.newPage();
  pagina.on("pageerror", (error) => errores.push(error.message));
  pagina.on("console", (mensaje) => { if (mensaje.type() === "error") errores.push(mensaje.text()); });
  return Object.assign(pagina, {
    errores,
    ir: (destino) => pagina.goto(direccion(destino), { waitUntil: "networkidle" }),
    cerrar: () => contexto.close(),
  });
}

export function sql(consulta) {
  return execFileSync("psql", [BASE, "-v", "ON_ERROR_STOP=1", "-qAt", "-c", consulta], { encoding: "utf8" }).trim();
}

let numero = 0;

// Crea la cuenta directo en el servidor local, como si ya se hubiera registrado.
export async function persona(nombre, { rol = "usuario" } = {}) {
  numero += 1;
  const correo = `${nombre.toLowerCase()}-${process.pid}-${numero}@ejemplo.invalid`;
  const respuesta = await fetch(`${API}/auth/v1/admin/users`, {
    method: "POST",
    headers: { apikey: CLAVE_SECRETA, authorization: `Bearer ${CLAVE_SECRETA}`, "content-type": "application/json" },
    body: JSON.stringify({
      email: correo, password: CONTRASENA, email_confirm: true,
      user_metadata: { registro: { nombre, apellido: "Prueba", zona: "El Mollar", mayor_de_edad: true, terminos: VERSION, privacidad: VERSION } },
    }),
  });
  if (!respuesta.ok) throw new Error(`No se pudo crear la cuenta: ${await respuesta.text()}`);
  const { id } = await respuesta.json();
  if (rol !== "usuario") sql(`update public.roles_usuario set rol = '${rol}' where usuario_id = '${id}'`);
  return { id, nombre, correo };
}

// Ingresa con el formulario, como lo haría la persona.
export async function ingresar({ correo }, tipo, contrasena = CONTRASENA) {
  const pagina = await dispositivo(tipo);
  await pagina.ir("cuenta.html");
  await pagina.fill("#ingresar-correo", correo);
  await pagina.fill("#ingresar-contrasena", contrasena);
  await pagina.click("#form-ingresar [type=submit]");
  await pagina.waitForURL(/perfil\.html/);
  await pagina.waitForSelector("#tarjeta-perfil h2");
  return pagina;
}

export const dentroDe = (dias) => new Date(Date.now() - 3 * 3600e3 + dias * 86400e3).toISOString().slice(0, 10);

// Una foto de verdad, hecha en el navegador.
export async function foto(pagina, { ancho = 2400, alto = 1800, nombre = "foto.jpg" } = {}) {
  const datos = await pagina.evaluate(async ([w, h]) => {
    const lienzo = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const contexto = lienzo.getContext("2d");
    const color = contexto.createLinearGradient(0, 0, w, h);
    color.addColorStop(0, "#606b42");
    color.addColorStop(1, "#b58c79");
    contexto.fillStyle = color;
    contexto.fillRect(0, 0, w, h);
    return lienzo.toDataURL("image/jpeg", 0.9).split(",")[1];
  }, [ancho, alto]);
  return { name: nombre, mimeType: "image/jpeg", buffer: Buffer.from(datos, "base64") };
}
