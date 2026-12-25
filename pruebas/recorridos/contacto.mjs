// Consultas a la administración: enviar, responder y leer la respuesta.

import { test } from "node:test";
import assert from "node:assert/strict";
import { dispositivo, ingresar, persona, sql } from "../navegador.mjs";

test("Una consulta llega a la administración y la respuesta vuelve", async () => {
  const [rita, sonia, jefa] = [await persona("Rita"), await persona("Sonia"), await persona("Jefa", { rol: "administrador" })];
  const vecina = await ingresar(rita);
  await vecina.click('#panel a[href="contacto.html"]');
  await vecina.waitForSelector("#lista-consultas li");
  await vecina.fill("#consulta-texto", "¿Puedo publicar <b>dos</b> viajes?");
  await vecina.click("#form-consulta [type=submit]");
  await vecina.waitForSelector("#lista-consultas .tarjeta-admin");
  assert.equal(await vecina.inputValue("#consulta-texto"), "");

  const administracion = await ingresar(jefa);
  await administracion.ir("admin.html#consultas");
  const tarjeta = administracion.locator(".tarjeta-admin", { hasText: "Rita" });
  assert.match(await tarjeta.innerText(), /¿Puedo publicar <b>dos<\/b> viajes\?/, "lo escrito se muestra como texto");
  await tarjeta.locator(".medida > summary").click();
  await tarjeta.locator("textarea").fill("Sí, hasta diez publicaciones por día.");
  await tarjeta.locator("[type=submit]").click();
  await tarjeta.waitFor({ state: "detached" });

  await vecina.ir("notificaciones.html");
  await vecina.click('#lista-notificaciones a[href="contacto.html#consultas"]');
  await vecina.waitForSelector("#lista-consultas .tarjeta-admin");
  assert.match(await vecina.innerText("#lista-consultas"), /hasta diez publicaciones/);

  const otra = await ingresar(sonia);
  await otra.ir("contacto.html");
  assert.match(await otra.innerText("#lista-consultas"), /Todavía no escribiste/, "nadie más la ve");
  assert.deepEqual([...vecina.errores, ...administracion.errores, ...otra.errores], []);
  await Promise.all([vecina.cerrar(), administracion.cerrar(), otra.cerrar()]);
});

test("Una cuenta suspendida puede pedir que revisen la medida; sin cuenta se explica cómo", async () => {
  const tito = await persona("Tito");
  sql(`insert into public.suspensiones (usuario_id, motivo) values ('${tito.id}', 'Prueba')`);
  const suspendido = await ingresar(tito);
  await suspendido.click("#suspension a");
  await suspendido.waitForSelector("#lista-consultas li");
  assert.equal(await suspendido.inputValue("#consulta-tema"), "cuenta");
  await suspendido.fill("#consulta-texto", "Creo que fue un error, ¿lo revisan?");
  await suspendido.click("#form-consulta [type=submit]");
  await suspendido.waitForSelector("#lista-consultas .tarjeta-admin");
  const visita = await dispositivo();
  await visita.ir("contacto.html");
  assert.ok(await visita.isHidden("#form-consulta"));
  assert.match(await visita.innerText("main"), /iniciativa comunitaria independiente/);
  assert.deepEqual([...suspendido.errores, ...visita.errores], []);
  await Promise.all([suspendido.cerrar(), visita.cerrar()]);
});
