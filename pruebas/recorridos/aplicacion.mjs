// La aplicación instalable: qué se guarda, sin conexión y versiones nuevas.

import { test } from "node:test";
import assert from "node:assert/strict";
import { CELULAR, direccion, dispositivo, ingresar, persona } from "../navegador.mjs";
import { servir } from "../servidor.mjs";

const INSTALABLE = { ...CELULAR, serviceWorkers: "allow" };
const guardadaDelTodo = (pagina) => pagina.evaluate(async () => { await navigator.serviceWorker.ready; while (!navigator.serviceWorker.controller) await new Promise((listo) => { setTimeout(listo, 50); }); });

test("El manifiesto y sus iconos existen", async () => {
  const manifiesto = await (await fetch(direccion("manifest.webmanifest"))).json();
  assert.equal(manifiesto.display, "standalone");
  for (const { src } of [...manifiesto.icons, ...(manifiesto.shortcuts || []).map(({ url }) => ({ src: url }))]) {
    assert.equal((await fetch(new URL(src, direccion("manifest.webmanifest")))).status, 200, src);
  }
});

test("Se guardan solo archivos públicos: nada de la cuenta, los mensajes ni las publicaciones", async () => {
  const pagina = await ingresar(await persona("Ulises"), INSTALABLE);
  await guardadaDelTodo(pagina);
  for (const vista of ["", "viajes.html", "mensajes.html", "notificaciones.html", "explorar.html"]) await pagina.ir(vista);
  const guardado = await pagina.evaluate(async () => {
    const direcciones = [];
    const textos = [];
    for (const nombre of await caches.keys()) {
      const deposito = await caches.open(nombre);
      for (const pedido of await deposito.keys()) {
        direcciones.push(pedido.url);
        textos.push(await (await deposito.match(pedido)).text());
      }
    }
    return { direcciones, todo: textos.join("") };
  });
  assert.ok(guardado.direcciones.length > 60);
  assert.ok(guardado.direcciones.every((url) => url.startsWith(direccion()) && /\.(html|js|css|svg|png|woff2|webmanifest)\?v=\w{12}$/.test(url)), guardado.direcciones.join("\n"));
  assert.doesNotMatch(guardado.todo, /Ulises|access_token":/);
  assert.deepEqual(pagina.errores, []);
  await pagina.cerrar();
});

test("Sin conexión: avisa, no envía y se recupera", async () => {
  const pagina = await ingresar(await persona("Rosa"), INSTALABLE);
  await guardadaDelTodo(pagina);
  await pagina.ir("viajes.html#ofrecer");
  await pagina.context().setOffline(true);
  await pagina.waitForSelector("#franja-conexion");
  await pagina.fill("#ofrecer-observaciones", "Sigo acá");
  await pagina.evaluate(() => { document.querySelector("[data-publicar=ofrece]").noValidate = true; });
  await pagina.click("[data-publicar=ofrece] [type=submit]");
  await pagina.waitForSelector(".aviso--visible");
  assert.match(await pagina.innerText("#aviso"), /no se envió nada/);
  assert.equal(await pagina.inputValue("#ofrecer-observaciones"), "Sigo acá");

  await pagina.goto(direccion("mensajes.html"));
  assert.match(await pagina.innerText("h1"), /No hay conexión/);
  await pagina.goto(direccion("terminos.html"));
  assert.match(await pagina.innerText("h1"), /Términos/, "los textos se leen igual");
  await pagina.goto(direccion("mensajes.html"));
  await pagina.context().setOffline(false);
  await pagina.click("#reintentar");
  await pagina.waitForSelector("#lista-conversaciones");
  await pagina.cerrar();
});

test("Una versión nueva se ofrece y se aplica recién al tocar Actualizar", async () => {
  let titulo = "Explorar";
  const sitio = await servir(0, (ruta, contenido) => (ruta === "explorar.html" ? contenido.replace("<h1>Explorar</h1>", `<h1>${titulo}</h1>`) : contenido));
  const pagina = await dispositivo(INSTALABLE);
  await pagina.goto(`${sitio.direccion}explorar.html`, { waitUntil: "networkidle" });
  await guardadaDelTodo(pagina);
  assert.equal(await pagina.locator("#version-nueva").count(), 0, "la primera vez no hay nada que avisar");
  titulo = "Explorar, segunda versión";
  await pagina.reload({ waitUntil: "networkidle" });
  await pagina.waitForSelector("#version-nueva");
  assert.equal(await pagina.innerText("h1"), "Explorar", "hasta aceptar sigue la anterior, entera");
  await pagina.click("#version-nueva button");
  await pagina.waitForFunction(() => /segunda versión/.test(document.querySelector("h1")?.textContent));
  assert.equal(await pagina.evaluate(async () => (await caches.keys()).length), 1, "la versión anterior se borra");
  await pagina.cerrar();
  sitio.cerrar();
});
