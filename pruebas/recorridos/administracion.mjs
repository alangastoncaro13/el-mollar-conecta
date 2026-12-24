import { test } from "node:test";
import assert from "node:assert/strict";
import { COMPUTADORA, CELULAR, foto, ingresar, persona } from "../navegador.mjs";

const SECCIONES = ["resumen", "reportes", "publicaciones", "usuarios", "emprendimientos", "invitaciones", "comunicados", "ajustes", "registro"];

test("Emprendimiento: enviar con foto, pedir cambios, corregir, aprobar, consultar y reportar", async () => {
  const administra = await ingresar(await persona("Marta", { rol: "administrador" }), COMPUTADORA);
  const emprende = await ingresar(await persona("Nico"));
  const vecina = await ingresar(await persona("Olga"));

  await emprende.ir("publicar-emprendimiento.html");
  await emprende.fill("#nombre", "Dulces de Nico");
  await emprende.selectOption("#categoria", "gastronomia");
  await emprende.fill("#resumen", "Dulces caseros por encargo");
  await emprende.fill("#ofrece", "Dulce de cayote\nMermelada");
  await emprende.setInputFiles("#imagen", await foto(emprende));
  await emprende.fill("#responsable", "Nico Prueba");
  await emprende.fill("#contacto", "nico@ejemplo.invalid");
  await emprende.check("[name=autorizacion]");
  await emprende.click("#enviar-solicitud");
  await emprende.waitForSelector('a[href="perfil.html#emprendimientos"]');

  const ficha = administra.locator(".tarjeta-admin", { hasText: "Dulces de Nico" });
  await administra.ir("admin.html#emprendimientos");
  await ficha.getByText("Pedir cambios", { exact: true }).first().click();
  await ficha.locator('[data-decision="pedir_cambios"] textarea').fill("Contá en qué zona entregás");
  await ficha.locator('[data-decision="pedir_cambios"] [type=submit]').click();
  await ficha.getByText("Esperando cambios").waitFor();

  await emprende.ir("perfil.html#emprendimientos");
  await emprende.click("#mis-emprendimientos a:has-text('Editar')");
  await emprende.waitForSelector(".vista-previa img");
  assert.match(await emprende.innerText("#estado-solicitud"), /en qué zona/);
  await emprende.fill("#zona", "El Mollar y Cerrillos");
  await emprende.check("[name=autorizacion]");
  await emprende.click("#enviar-solicitud");
  await emprende.waitForSelector('a[href="perfil.html#emprendimientos"]');

  await administra.ir("./");
  await administra.ir("admin.html#emprendimientos");
  await ficha.locator("[data-aprobar]").click();
  await ficha.getByText("Publicado", { exact: true }).waitFor();

  await vecina.ir("emprendimiento.html?id=dulces-de-nico");
  const contenido = await vecina.innerText("#ficha");
  assert.match(contenido, /Mermelada/);
  assert.doesNotMatch(contenido, /Nico Prueba|nico@/, "los datos privados no se publican");
  await vecina.click(".contactar > summary");
  await vecina.fill("#consulta", "¿Hacen envíos?");
  await vecina.click("[data-escribir] [type=submit]");
  await vecina.waitForSelector(".mensaje--propio");
  await emprende.ir("mensajes.html");
  assert.match(await emprende.innerText("#lista-conversaciones"), /Hacen envíos/);

  await vecina.ir("emprendimiento.html?id=dulces-de-nico");
  await vecina.click(".reporte > summary");
  await vecina.selectOption("#reporte-motivo", "otro");
  await vecina.fill("#reporte-detalle", "Es una prueba");
  await vecina.click("[data-reportar] [type=submit]");
  await vecina.getByText("Recibimos tu reporte").waitFor();
  await administra.ir("./");
  await administra.ir("admin.html#reportes");
  const reporte = administra.locator(".tarjeta-admin", { hasText: "Es una prueba" });
  await reporte.getByText("Desestimar", { exact: true }).first().click();
  await reporte.locator('[data-medida="desestimar"] textarea').fill("Era una prueba");
  await reporte.locator('[data-medida="desestimar"] [type=submit]').click();
  await reporte.waitFor({ state: "detached" });

  assert.deepEqual([...administra.errores, ...emprende.errores, ...vecina.errores], []);
  await Promise.all([administra.cerrar(), emprende.cerrar(), vecina.cerrar()]);
});

test("Suspender una cuenta y publicar un comunicado", async () => {
  const administra = await ingresar(await persona("Paula", { rol: "administrador" }));
  const suspendida = await ingresar(await persona("Quique"));
  await administra.ir("admin.html#usuarios");
  const tarjeta = administra.locator(".tarjeta-admin", { hasText: "Quique" });
  await tarjeta.getByText("Suspender cuenta", { exact: true }).first().click();
  await tarjeta.locator('[data-medida="suspender"] textarea').fill("Prueba de suspensión");
  await tarjeta.locator('[data-medida="suspender"] [type=submit]').click();
  await tarjeta.getByText("Suspendida", { exact: true }).waitFor();
  await suspendida.ir("perfil.html");
  assert.match(await suspendida.innerText("#suspension"), /Prueba de suspensión/);

  await administra.ir("./");
  await administra.ir("admin.html#comunicados");
  await administra.fill("[data-medida=comunicado] [name=titulo]", "Corte de agua de prueba");
  await administra.fill("[data-medida=comunicado] [name=cuerpo]", "Mañana a la mañana.");
  await administra.click("[data-medida=comunicado] [type=submit]");
  await administra.locator("#contenido-admin li", { hasText: "Corte de agua de prueba" }).waitFor();
  await suspendida.ir("notificaciones.html");
  assert.match(await suspendida.innerText("#lista-comunicados"), /No es un aviso oficial/);
  assert.deepEqual([...administra.errores, ...suspendida.errores], []);
  await Promise.all([administra.cerrar(), suspendida.cerrar()]);
});

test("Las secciones del panel y del perfil abren sin errores ni desbordes", async () => {
  const cuenta = await persona("Rosa", { rol: "administrador" });
  await Promise.all([CELULAR, COMPUTADORA].map(async (tamano) => {
    const pagina = await ingresar(cuenta, tamano);
    const vistas = [...SECCIONES.map((seccion) => `admin.html#${seccion}`), "perfil.html", "perfil.html#editar", "perfil.html#emprendimientos",
      "publicaciones.html", "mensajes.html", "mensajes.html#bloqueados", "notificaciones.html"];
    for (const vista of vistas) {
      await pagina.goto("about:blank");
      await pagina.ir(vista);
      assert.deepEqual(pagina.errores, [], vista);
      assert.ok(await pagina.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${vista} se desborda`);
    }
    await pagina.cerrar();
  }));
});

test("Una cuenta común no entra al panel", async () => {
  const pagina = await ingresar(await persona("Saul"));
  await pagina.ir("admin.html#usuarios");
  assert.match(await pagina.innerText("#contenido-admin"), /No tenés permiso/);
  await pagina.cerrar();
});
