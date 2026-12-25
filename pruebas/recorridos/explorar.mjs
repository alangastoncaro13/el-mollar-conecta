import { test } from "node:test";
import assert from "node:assert/strict";
import { dentroDe, dispositivo, ingresar, persona, sql } from "../navegador.mjs";

const como = ({ id }, orden) => sql(`begin; select set_config('request.jwt.claims', '{"sub": "${id}", "role": "authenticated"}', true); set local role authenticated; ${orden}; commit`).split("\n").pop();

test("Buscar desde el inicio, filtrar, abrir y compartir la búsqueda", async () => {
  const autora = await persona("Marta");
  como(autora, `select public.publicar('clasificados', '{"tipo": "regalo", "categoria": "hogar", "titulo": "Sillón <b>violeta</b>", "descripcion": "Con almohadones", "zona": "El Mollar", "estado_producto": "usado"}')`);
  como(autora, `select public.publicar('ayuda', '{"tipo": "ofrece", "categoria": "herramientas", "titulo": "Presto escalera violeta", "descripcion": "De seis escalones", "zona": "El Mollar"}')`);
  const visita = await dispositivo();
  await visita.ir("");
  await visita.fill("#buscar", "VIOLETAS");
  await visita.press("#buscar", "Enter");
  await visita.waitForURL(/explorar\.html\?buscar=VIOLETAS/);
  await visita.waitForSelector("#resultados-agrupados .resultado");
  assert.deepEqual(await visita.locator("#resultados-agrupados h3[id]").allInnerTexts(), ["Ayuda vecinal", "Clasificados"], "agrupa por módulo, sin importar mayúsculas ni plural");
  assert.equal(await visita.locator("#resultados-agrupados .resultado").count(), 2);
  assert.match(await visita.innerText("#resultados-agrupados"), /Sillón <b>violeta<\/b>/, "lo escrito se muestra como texto");

  await visita.click("#secciones-explorar label:has([value=ayuda])");
  await visita.waitForFunction(() => document.querySelectorAll("#resultados .resultado").length === 1);
  assert.match(visita.url(), /buscar=VIOLETAS&en=ayuda/);
  await visita.reload({ waitUntil: "networkidle" });
  assert.equal(await visita.locator("#resultados .resultado").count(), 1, "la dirección guarda la búsqueda");
  await visita.click("#resultados .resultado a");
  await visita.waitForSelector("#detalle-ayuda h1");
  assert.match(await visita.innerText("#detalle-ayuda h1"), /Presto escalera violeta/);

  await visita.ir("explorar.html?buscar=drugstore");
  assert.match(await visita.innerText("#resultados-emprendimientos"), /Drugstore El Mollar/);
  assert.match(await visita.innerText("#resultados"), /No encontramos publicaciones/);
  await visita.ir("explorar.html?en=ayuda");
  await visita.click('#categorias-explorar a[href="ayuda.html?categoria=herramientas"]');
  await visita.waitForSelector("#lista-ayuda .viaje");
  assert.match(await visita.innerText("#lista-ayuda"), /Presto escalera violeta/);
  assert.deepEqual(visita.errores, []);
  await visita.cerrar();
});

test("Resultados de a 20", async () => {
  const autoras = [await persona("Nilda"), await persona("Nora"), await persona("Noel")];
  for (let i = 0; i < 23; i += 1) como(autoras[i % 3], `select public.publicar('clasificados', '{"tipo": "regalo", "categoria": "hogar", "titulo": "Maceta turquesa ${i}", "descripcion": "De barro", "zona": "El Mollar", "estado_producto": "usado"}')`);
  const visita = await dispositivo();
  await visita.ir("");
  assert.equal(await visita.locator("#lista-ultimo .resultado").count(), 4, "el inicio muestra lo último");
  await visita.ir("explorar.html?buscar=turquesa");
  assert.equal(await visita.locator("#resultados-agrupados .resultado").count(), 4);
  assert.match(await visita.innerText("#resultados-agrupados"), /Más de 20/);
  await visita.click("[data-ver-modulo=clasificados]");
  await visita.waitForSelector("#resultados .resultado");
  assert.match(visita.url(), /buscar=turquesa&en=clasificados/);
  assert.equal(await visita.locator("#resultados-agrupados .resultado").count(), 0);
  assert.equal(await visita.locator("#resultados .resultado").count(), 20);
  await visita.click("#ver-mas-resultados");
  await visita.waitForFunction(() => document.querySelectorAll("#resultados .resultado").length === 23);
  assert.ok(await visita.isHidden("#ver-mas-resultados"));
  assert.deepEqual(visita.errores, []);
  await visita.cerrar();
});

test("Mi actividad: contador, por responder, en curso y anteriores; la ficha abierta se pone al día", async () => {
  const [olga, pablo] = [await persona("Olga"), await persona("Pablo")];
  const viaje = como(olga, `select public.publicar('viajes', jsonb_build_object('tipo', 'ofrece', 'origen', 'El Mollar', 'destino', 'Salta', 'fecha', '${dentroDe(2)}', 'hora', '08:00', 'lugares', 3, 'equipaje', 'mano'))`);
  como(pablo, `select public.responder('${viaje}', 2)`);
  const ofrece = await ingresar(olga);
  const pide = await ingresar(pablo);

  await ofrece.ir("");
  await ofrece.waitForSelector('#navegacion [data-contador="actividad"]:not([hidden])');
  await ofrece.click('#navegacion a[href="mi-actividad.html"]');
  await ofrece.waitForSelector("#por-responder .fila");
  assert.match(await ofrece.innerText("#por-responder"), /Pablo.*pidió coordinar tu viaje, 2 lugares/s);
  await pide.ir(`viajes.html#publicacion/${viaje}`);
  assert.match(await pide.innerText(".coordinacion"), /Pendiente/);

  await ofrece.click("#por-responder a");
  await ofrece.click('[data-flujo="aceptar"]');
  await ofrece.waitForSelector(".solicitud .contactar");
  await pide.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await pide.waitForSelector(".contactar");
  await pide.click(".contactar > summary");
  await pide.fill("#mensaje-privado", "Sin terminar");
  // Quien publicó puede sacar a alguien que ya había aceptado.
  await ofrece.click(".solicitud .eliminar > summary");
  await ofrece.click("[data-quitar-participante]");
  await ofrece.waitForSelector("[data-quitar-participante]", { state: "detached" });
  assert.match(await ofrece.innerText("#detalle-viaje"), /3 lugares/, "el lugar queda libre");
  await pide.evaluate(() => ponerAlDia());
  assert.equal(await pide.inputValue("#mensaje-privado"), "Sin terminar", "no se pierde lo que se estaba escribiendo");
  await pide.ir("notificaciones.html");
  assert.match(await pide.innerText("#lista-notificaciones"), /Ya no participás/);
  await pide.ir("mi-actividad.html");
  await pide.click("details.copia > summary");
  assert.match(await pide.innerText("#anteriores"), /Le escribiste a Olga/);
  assert.deepEqual([...ofrece.errores, ...pide.errores], []);
  await Promise.all([ofrece.cerrar(), pide.cerrar()]);
});
