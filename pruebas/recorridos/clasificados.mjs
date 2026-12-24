import { test } from "node:test";
import assert from "node:assert/strict";
import { COMPUTADORA, foto, ingresar, persona, sql } from "../navegador.mjs";

test("Clasificado de punta a punta: fotos, favorito, consulta, precio, venta y eliminación", async () => {
  const eva = await persona("Eva");
  const vende = await ingresar(eva);
  const compra = await ingresar(await persona("Fede"), COMPUTADORA);
  const archivos = () => Number(sql(`select count(*) from storage.objects where bucket_id = 'publicaciones' and name like '${eva.id}/%'`));

  await vende.ir("clasificados.html#publicar");
  await vende.setInputFiles("#clasificado-fotos", [await foto(vende), await foto(vende, { ancho: 900, alto: 1200, nombre: "otra.jpg" })]);
  await vende.waitForSelector("[data-foto-principal]");
  await vende.selectOption("#clasificado-categoria", { index: 1 });
  await vende.fill("#clasificado-titulo", "Bicicleta de paseo");
  await vende.fill("#clasificado-descripcion", "Rodado 26. Más fotos en ejemplo.com");
  await vende.selectOption("#clasificado-condicion", { index: 1 });
  await vende.fill("#clasificado-precio", "80000");
  await vende.fill("#clasificado-zona", "El Mollar");
  await vende.locator("[name=entregas]").first().check();
  await vende.check("#formulario-clasificado [name=condiciones]");
  await vende.click("#enviar-clasificado");
  assert.match(await vende.$eval("#clasificado-descripcion", (campo) => campo.validationMessage), /páginas web/);
  await vende.fill("#clasificado-descripcion", "Rodado 26, con canasto.");
  await vende.click("#enviar-clasificado");
  await vende.waitForURL(/#publicacion\//);
  const aviso = new URL(vende.url()).hash;
  assert.equal(archivos(), 4, "cada foto se guarda en dos tamaños");
  await vende.waitForFunction(() => document.getElementById("foto-principal")?.naturalWidth === 1600);

  // Una foto de otra carpeta, aunque se arme el pedido a mano, se rechaza.
  await assert.rejects(compra.evaluate(async (dueno) => {
    const { error } = await Conexion.cliente.storage.from("publicaciones").upload(`${dueno}/${crypto.randomUUID()}.jpg`, new Blob(["x"], { type: "image/jpeg" }));
    if (error) throw error;
  }, eva.id));
  compra.errores.length = 0;

  await compra.ir(`clasificados.html${aviso}`);
  await compra.click("[data-guardar]");
  await compra.waitForSelector('[data-guardar][aria-pressed="true"]');
  await compra.ir("./");
  await compra.ir("clasificados.html#guardados");
  assert.match(await compra.innerText("#lista-guardados"), /Bicicleta/);
  await compra.ir("./");
  await compra.ir(`clasificados.html${aviso}`);
  await compra.click(".contactar > summary");
  await compra.fill("#mensaje-contacto", "¿Sigue disponible?");
  await compra.click("[data-escribir] [type=submit]");
  await compra.waitForSelector(".mensaje--propio");

  await vende.fill("#precio-rapido", "75000");
  await vende.click("[data-precio-rapido] [type=submit]");
  await vende.waitForFunction(() => /75\.000/.test(document.querySelector(".detalle-clasificado__precio").textContent));
  await vende.click('[data-flujo="vendido"]');
  await vende.waitForFunction(() => /No aparece en el listado/.test(document.querySelector(".administrar").textContent));
  await vende.click(".gestion .eliminar > summary");
  await vende.click('[data-gestion="eliminar"]');
  await vende.waitForURL(/#lista/);
  await vende.waitForLoadState("networkidle");
  assert.equal(archivos(), 0, "al eliminar se borran sus archivos");
  assert.deepEqual([...vende.errores, ...compra.errores], []);
  await Promise.all([vende.cerrar(), compra.cerrar()]);
});
