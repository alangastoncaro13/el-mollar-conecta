// Sirve el sitio en esta computadora conectado a la base LOCAL.
//
// Los archivos no se modifican: la dirección y la clave de Supabase se cambian al
// entregarlos, en js/config.js y en la política de contenido (CSP) de cada página.
//
//   node pruebas/servidor.mjs        y abrir http://127.0.0.1:8000

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { API, CLAVE_PUBLICA } from "./local.mjs";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg" };

const config = await readFile(join(RAIZ, "js/config.js"), "utf8");
const [urlPublicada] = config.match(/https:\/\/[a-z0-9]+\.supabase\.co/);
const [clavePublicada] = config.match(/sb_publishable_[\w-]+/);

export function servir(puerto = 0) {
  const servidor = createServer(async (pedido, respuesta) => {
    const ruta = normalize(decodeURIComponent(new URL(pedido.url, "http://local").pathname));
    const archivo = join(RAIZ, ruta.endsWith("/") ? `${ruta}index.html` : ruta);
    const tipo = TIPOS[extname(archivo)];
    try {
      if (!tipo) throw new Error("No se publica");
      let contenido = await readFile(archivo);
      if ([".html", ".js"].includes(extname(archivo))) {
        contenido = contenido.toString().replaceAll(urlPublicada, API).replaceAll(clavePublicada, CLAVE_PUBLICA);
      }
      respuesta.writeHead(200, { "content-type": `${tipo}; charset=utf-8`, "cache-control": "no-store" }).end(contenido);
    } catch {
      respuesta.writeHead(404).end();
    }
  });
  return new Promise((listo) => {
    servidor.listen(puerto, "127.0.0.1", () => listo({ direccion: `http://127.0.0.1:${servidor.address().port}/`, cerrar: () => servidor.close() }));
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log((await servir(8000)).direccion);
