import { test } from "node:test";
import assert from "node:assert/strict";
import { COMPUTADORA, dentroDe, dispositivo, ingresar, persona } from "../navegador.mjs";

test("Viaje de punta a punta: publicar, pedir lugar, aceptar, avisar, escribir y cancelar", async () => {
  const [ana, beto] = [await persona("Ana"), await persona("Beto")];
  const [conduce, viaja, visita] = [await ingresar(ana, COMPUTADORA), await ingresar(beto), await dispositivo()];

  await conduce.ir("viajes.html#ofrecer");
  await conduce.selectOption("#ofrecer-destino", { index: 2 });
  await conduce.fill("#ofrecer-fecha", dentroDe(2));
  await conduce.fill("#ofrecer-hora", "08:30");
  await conduce.selectOption("#ofrecer-lugares", "2");
  await conduce.fill("#ofrecer-observaciones", "Llamame al 387 555 1234");
  await conduce.check("[data-publicar=ofrece] [name=licencia]");
  await conduce.check("[data-publicar=ofrece] [name=condiciones]");
  await conduce.click("[data-publicar=ofrece] [type=submit]");
  assert.match(await conduce.$eval("#ofrecer-observaciones", (campo) => campo.validationMessage), /teléfonos/, "no deja publicar un teléfono");
  await conduce.fill("#ofrecer-observaciones", "Salgo de la entrada <img src=x onerror=alert(1)>");
  await conduce.click("[data-publicar=ofrece] [type=submit]");
  await conduce.waitForURL(/#publicacion\//);
  const viaje = new URL(conduce.url()).hash;

  await visita.ir(`viajes.html${viaje}`);
  assert.match(await visita.innerText("#detalle-viaje"), /<img src=x/, "lo escrito se muestra como texto");
  await visita.click("[data-responder] [type=submit]");
  await visita.waitForSelector("dialog[open]");
  await visita.cerrar();

  await viaja.ir(`viajes.html${viaje}`);
  await viaja.selectOption("#respuesta-lugares", { label: "2" });
  await viaja.click("[data-responder] [type=submit]");
  await viaja.waitForSelector('[data-flujo="cancelar-solicitud"]');

  await conduce.ir("notificaciones.html");
  assert.ok(await conduce.locator("#lista-notificaciones .fila--nueva").count() >= 1, "llega el aviso de la solicitud");
  await conduce.ir(`viajes.html${viaje}`);
  await conduce.click('[data-flujo="aceptar"]');
  await conduce.waitForSelector(".solicitud .contactar");
  assert.match(await conduce.innerText("#detalle-viaje"), /Completo/);

  await viaja.ir("./");
  await viaja.ir(`viajes.html${viaje}`);
  await viaja.click(".contactar > summary");
  await viaja.fill("#mensaje-privado", "¡Gracias! ¿Dónde nos encontramos?");
  await viaja.click("[data-escribir] [type=submit]");
  await viaja.waitForURL(/mensajes\.html#conversacion/);
  await viaja.waitForSelector(".mensaje--propio");

  await conduce.ir("mensajes.html");
  await conduce.click("#lista-conversaciones a");
  await conduce.waitForSelector(".mensaje");
  await conduce.fill("#texto-mensaje", "En la entrada, a las ocho y media");
  await conduce.press("#texto-mensaje", "Enter");
  await conduce.waitForSelector(".mensaje--propio");
  await viaja.waitForSelector(".mensaje:not(.mensaje--propio)", { timeout: 20000 });

  // Un bloqueo corta la conversación de los dos lados.
  await viaja.click('[data-bloquear="true"]');
  await viaja.waitForSelector('[data-bloquear="false"]');
  assert.ok(await viaja.isHidden("#form-mensaje"));
  await conduce.fill("#texto-mensaje", "¿Hola?");
  await conduce.press("#texto-mensaje", "Enter");
  await conduce.waitForSelector("#form-mensaje .error-formulario:not([hidden])");
  conduce.errores.length = 0; // El rechazo esperado queda en la consola.

  await conduce.ir(`viajes.html${viaje}`);
  await conduce.click('[data-flujo="cancelar"]');
  await conduce.waitForSelector('[data-flujo="cancelar"]', { state: "detached" });
  await viaja.ir("notificaciones.html");
  assert.match(await viaja.innerText("#lista-notificaciones"), /Se canceló/);

  assert.deepEqual([...conduce.errores, ...viaja.errores], []);
  await Promise.all([conduce.cerrar(), viaja.cerrar()]);
});
