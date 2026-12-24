// Escribe en sw.js la lista de archivos que guarda la aplicación, con su huella.
//
//   node pruebas/version.mjs             después de cambiar un archivo del sitio
//   node pruebas/version.mjs --revisar   falla si la lista quedó vieja

import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const CARPETAS = { ".": /\.(html|webmanifest)$/, css: /\.css$/, js: /\.js$/, "js/externo": /\.js$/, assets: /\.svg$/, "assets/fuentes": /\.woff2$/, "assets/iconos": /-192\.png$/ };
// La demostración y la página de error se piden solo cuando hacen falta.
const AFUERA = ["404.html", "js/demo.js"];

const huella = (contenido) => createHash("sha256").update(contenido).digest("hex").slice(0, 12);

// leer(ruta): el contenido que recibe el navegador. Las pruebas usan otro.
export async function escribirLista(leer = (ruta) => readFile(join(RAIZ, ruta))) {
  const rutas = (await Promise.all(Object.entries(CARPETAS).map(async ([carpeta, patron]) => (await readdir(join(RAIZ, carpeta)))
    .filter((nombre) => patron.test(nombre)).map((nombre) => (carpeta === "." ? nombre : `${carpeta}/${nombre}`))))).flat()
    .filter((ruta) => !AFUERA.includes(ruta)).sort();
  const huellas = await Promise.all(rutas.map(async (ruta) => [ruta, huella(await leer(ruta))]));
  const sw = await readFile(join(RAIZ, "sw.js"), "utf8");
  const lista = `// <lista>
const VERSION = "${huella(JSON.stringify(huellas))}";
const ARCHIVOS = ${JSON.stringify(Object.fromEntries(huellas), null, 2).replace(/"\n}/, '",\n}')};
// </lista>`;
  return { anterior: sw, nuevo: sw.replace(/\/\/ <lista>[\s\S]*\/\/ <\/lista>/, () => lista) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { anterior, nuevo } = await escribirLista();
  if (process.argv.includes("--revisar")) {
    if (anterior !== nuevo) throw new Error("sw.js quedó viejo. Corré: node pruebas/version.mjs");
  } else {
    await writeFile(join(RAIZ, "sw.js"), nuevo);
    console.log(nuevo.match(/VERSION = "(\w+)"/)[1]);
  }
}
