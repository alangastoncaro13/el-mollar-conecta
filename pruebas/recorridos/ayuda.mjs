import { test } from "node:test";
import assert from "node:assert/strict";
import { foto, ingresar, persona } from "../navegador.mjs";

test("Ayuda de punta a punta: pedir con foto, ofrecerse, aceptar, editar y resolver", async () => {
  const pide = await ingresar(await persona("Caro"));
  const ayuda = await ingresar(await persona("Dani"));

  await pide.ir("ayuda.html#publicar/necesita");
  await pide.selectOption("#ayuda-categoria", "mandados");
  await pide.fill("#ayuda-titulo", "Traer un remedio de Cerrillos");
  await pide.fill("#ayuda-descripcion", "Ya está pago, hay que retirarlo.");
  await pide.fill("#ayuda-zona", "Cerca de la plaza");
  await pide.setInputFiles("#ayuda-imagen", await foto(pide));
  await pide.check("#formulario-ayuda [name=condiciones]");
  await pide.click("#enviar-ayuda");
  await pide.waitForURL(/#publicacion\//);
  await pide.waitForFunction(() => [...document.querySelectorAll("#detalle-ayuda img")].some((imagen) => imagen.naturalWidth > 0));
  const pedido = new URL(pide.url()).hash;

  await ayuda.ir(`ayuda.html${pedido}`);
  await ayuda.click('[data-flujo="responder"]');
  await ayuda.waitForSelector('[data-flujo="cancelar-solicitud"]');

  await pide.ir("./");
  await pide.ir(`ayuda.html${pedido}`);
  await pide.click('[data-flujo="aceptar"]');
  await pide.waitForSelector(".solicitud .contactar");
  await pide.click('a[href^="#editar/"]');
  await pide.fill("#ayuda-titulo", "Traer un remedio de Cerrillos, hoy");
  await pide.click("#enviar-ayuda");
  await pide.waitForURL(/#publicacion\//);
  await pide.waitForFunction(() => /hoy/.test(document.querySelector("#detalle-ayuda h1").textContent));
  await pide.click('[data-flujo="resolver"]');
  await pide.waitForSelector('[data-flujo="resolver"]', { state: "detached" });

  await ayuda.ir("notificaciones.html");
  const avisos = await ayuda.innerText("#lista-notificaciones");
  assert.match(avisos, /Aceptaron/);
  assert.match(avisos, /Hay cambios/);
  assert.match(avisos, /resuelto/);
  assert.deepEqual([...pide.errores, ...ayuda.errores], []);
  await Promise.all([pide.cerrar(), ayuda.cerrar()]);
});
