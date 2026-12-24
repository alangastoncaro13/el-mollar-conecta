import { test } from "node:test";
import assert from "node:assert/strict";
import { dentroDe, ingresar, persona } from "../navegador.mjs";

test("Actividad de punta a punta: cupo, punto de encuentro, lista de espera, novedad y cancelación", async () => {
  const organiza = await ingresar(await persona("Gabi"));
  const participa = await ingresar(await persona("Hugo"));
  const espera = await ingresar(await persona("Irma"));

  await organiza.ir("actividades.html#proponer");
  await organiza.fill("#actividad-titulo", "Caminata hasta el río");
  await organiza.selectOption("#actividad-categoria", { index: 1 });
  await organiza.fill("#actividad-descripcion", "Salida tranquila de dos horas.");
  await organiza.fill("#actividad-fecha", dentroDe(3));
  await organiza.fill("#actividad-desde", "09:00");
  await organiza.fill("#actividad-hasta", "11:00");
  await organiza.fill("#actividad-zona", "El Mollar");
  await organiza.fill("#actividad-cupo", "2");
  await organiza.selectOption("#actividad-publico", "adultos");
  await organiza.fill("#actividad-organizador", "Gabi");
  await organiza.check("#formulario-actividad [name=condiciones]");
  await organiza.click("#enviar-actividad");
  await organiza.waitForURL(/#actividad\//);
  const actividad = new URL(organiza.url()).hash;

  await participa.ir(`actividades.html${actividad}`);
  await participa.selectOption("#participar-personas", "2");
  await participa.click("[data-participar] [type=submit]");
  await participa.waitForSelector('[data-flujo="cancelar-participacion"]');

  await organiza.ir("./");
  await organiza.ir(`actividades.html${actividad}`);
  await organiza.click('[data-flujo="aceptar"]');
  await organiza.waitForSelector('[data-flujo="aceptar"]', { state: "detached" });
  await organiza.fill("#punto", "Portón verde de la entrada");
  await organiza.click("[data-punto] [type=submit]");
  await organiza.waitForSelector(".aviso--visible");

  await participa.ir("./");
  await participa.ir(`actividades.html${actividad}`);
  assert.match(await participa.innerText("#detalle-actividad"), /Portón verde/, "la persona confirmada ve el punto exacto");

  await espera.ir(`actividades.html${actividad}`);
  assert.doesNotMatch(await espera.innerText("#detalle-actividad"), /Portón verde/, "las demás no lo ven");
  assert.match(await espera.innerText("[data-participar]"), /lista de espera/);
  await espera.click("[data-participar] [type=submit]");
  await espera.waitForSelector('[data-flujo="cancelar-participacion"]');

  await organiza.ir("./");
  await organiza.ir(`actividades.html${actividad}`);
  await organiza.fill("#novedad", "Lleven agua");
  await organiza.click("[data-comunicar] [type=submit]");
  await organiza.waitForFunction(() => /Lleven agua/.test(document.getElementById("detalle-actividad").textContent));
  await organiza.click(".eliminar:has([data-flujo=cancelar]) > summary");
  await organiza.click('[data-flujo="cancelar"]');
  await organiza.waitForSelector('[data-flujo="cancelar"]', { state: "detached" });
  await espera.ir("notificaciones.html");
  assert.match(await espera.innerText("#lista-notificaciones"), /Se canceló/);
  assert.deepEqual([...organiza.errores, ...participa.errores, ...espera.errores], []);
  await Promise.all([organiza.cerrar(), participa.cerrar(), espera.cerrar()]);
});
