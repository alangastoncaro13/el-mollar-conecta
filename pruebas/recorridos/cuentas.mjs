import { test } from "node:test";
import assert from "node:assert/strict";
import { CORREOS } from "../local.mjs";
import { CONTRASENA, direccion, dispositivo, foto, ingresar, persona, sql } from "../navegador.mjs";

// El último correo que recibió esa dirección en el buzón local.
async function ultimoCorreo(para) {
  for (let intento = 0; intento < 20; intento += 1) {
    const { messages: mensajes } = await (await fetch(`${CORREOS}/api/v1/search?query=${encodeURIComponent(`to:"${para}"`)}`)).json();
    if (mensajes.length) return (await fetch(`${CORREOS}/api/v1/message/${mensajes[0].ID}`)).json();
    await new Promise((listo) => { setTimeout(listo, 250); });
  }
  throw new Error("No llegó el correo.");
}

test("Perfil: datos, foto y privacidad", async () => {
  const julia = await persona("Julia");
  const pagina = await ingresar(julia);
  await pagina.ir("perfil.html#editar");
  await pagina.setInputFiles("#elegir-foto", await foto(pagina));
  await pagina.waitForSelector("#quitar-foto:not([hidden])");
  await pagina.waitForFunction(() => document.querySelector("#foto-actual img")?.naturalWidth === 512);
  await pagina.fill("#perfil-presentacion", "Me gusta la huerta");
  await pagina.click("#form-perfil [type=submit]");
  await pagina.waitForFunction(() => /Me gusta la huerta/.test(document.getElementById("tarjeta-perfil").textContent));

  await pagina.click('a[href="#privacidad"], [href$="#privacidad"]');
  await pagina.waitForSelector("#vistas-de-otros > *");
  const [conCuenta, sinCuenta] = await pagina.locator("#vistas-de-otros > *").allInnerTexts();
  assert.match(conCuenta, /huerta/);
  assert.doesNotMatch(sinCuenta, /huerta/);
  assert.deepEqual(pagina.errores, []);
  await pagina.cerrar();
});

test("Contraseña olvidada: el enlace del correo permite elegir otra", async () => {
  const kevin = await persona("Kevin");
  const pagina = await dispositivo();
  await pagina.ir("cuenta.html#recuperar");
  await pagina.fill("#recuperar-correo", kevin.correo);
  await pagina.click("#form-recuperar [type=submit]");
  await pagina.waitForSelector('[data-vista="correo"]:not([hidden])');
  const { HTML: cuerpo } = await ultimoCorreo(kevin.correo);
  const enlace = new URL(cuerpo.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&"));
  // Cada recorrido abre el sitio en un puerto libre; el correo trae el de siempre.
  enlace.searchParams.set("redirect_to", enlace.searchParams.get("redirect_to"));
  const { headers } = await fetch(enlace, { redirect: "manual" });
  const destino = new URL(headers.get("location"));
  await pagina.goto("about:blank");
  await pagina.goto(direccion(`cuenta.html?paso=nueva-contrasena${destino.hash}`), { waitUntil: "networkidle" });
  await pagina.fill("#nueva-contrasena", "otra-clave-de-prueba");
  await pagina.click("#form-nueva [type=submit]");
  await pagina.waitForURL(/perfil\.html/);
  await (await ingresar(kevin, undefined, "otra-clave-de-prueba")).cerrar();
  await assert.rejects(ingresar(kevin));
  assert.deepEqual(pagina.errores, []);
  await pagina.cerrar();
});

test("Eliminar la cuenta borra todo, también las fotos", async () => {
  const lola = await persona("Lola");
  const pagina = await ingresar(lola);
  await pagina.ir("perfil.html#editar");
  await pagina.setInputFiles("#elegir-foto", await foto(pagina));
  await pagina.waitForSelector("#quitar-foto:not([hidden])");
  await pagina.ir("./");
  await pagina.ir("perfil.html#privacidad");
  await pagina.click(".eliminar > summary");
  await pagina.fill("#eliminar-contrasena", CONTRASENA);
  await pagina.check("[name=entiendo]");
  await pagina.click("#form-eliminar [type=submit]");
  await pagina.waitForFunction(() => /Borramos tu cuenta/.test(document.getElementById("motivo-no-disponible").textContent));
  assert.equal(sql(`select (select count(*) from auth.users where id = '${lola.id}') + (select count(*) from storage.objects where name like '${lola.id}/%')`), "0");
  await pagina.cerrar();
});
