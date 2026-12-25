// Todas las vistas, sin cuenta: abren sin errores y no se desbordan.

import { test } from "node:test";
import assert from "node:assert/strict";
import { CELULAR, COMPUTADORA, dispositivo } from "../navegador.mjs";

const VISTAS = [
  "", "?demo", "viajes.html", "viajes.html?demo", "viajes.html#condiciones", "ayuda.html", "ayuda.html?demo", "ayuda.html#condiciones",
  "clasificados.html", "clasificados.html?demo", "clasificados.html#condiciones", "actividades.html", "actividades.html?demo",
  "actividades.html#calendario", "actividades.html?demo#calendario", "actividades.html#condiciones", "emprendimientos.html",
  "emprendimiento.html?id=drugstore-el-mollar", "publicar-emprendimiento.html", "publicaciones.html#publicar", "cuenta.html", "cuenta.html#crear",
  "cuenta.html#recuperar", "publicar-emprendimiento.html?preparar", "terminos.html", "privacidad.html", "mensajes.html", "notificaciones.html", "admin.html",
  "explorar.html", "explorar.html?buscar=drugstore", "explorar.html?en=emprendimientos", "explorar.html?buscar=zzz", "mi-actividad.html", "guia.html", "contacto.html", "instalar.html", "sin-conexion.html",
];

for (const [nombre, tamano] of Object.entries({ celular: CELULAR, computadora: COMPUTADORA })) {
  test(`${VISTAS.length} vistas sin cuenta, en ${nombre}`, async () => {
    const pagina = await dispositivo(tamano);
    for (const vista of VISTAS) {
      // Cambiar solo el "#" no recarga la página: se sale primero.
      await pagina.goto("about:blank");
      await pagina.ir(vista);
      assert.deepEqual(pagina.errores, [], vista);
      const sobra = await pagina.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(sobra <= 0, `${vista || "inicio"} se desborda ${sobra} px`);
      assert.ok((await pagina.locator("main").innerText()).trim().length > 20, `${vista || "inicio"} está vacía`);
      assert.equal(await pagina.locator("#problema").count(), 0, vista);
    }
    await pagina.cerrar();
  });
}

test("El registro general está cerrado, en la página y en el servidor", async () => {
  const pagina = await dispositivo();
  await pagina.ir("cuenta.html#crear");
  assert.ok(await pagina.isVisible("#nota-cerrado"));
  assert.ok(await pagina.isHidden("#form-crear"));
  const codigo = await pagina.evaluate(async () => {
    const { error } = await Conexion.cliente.auth.signUp({ email: "alguien@ejemplo.invalid", password: "una-clave-de-prueba" });
    return error?.code;
  });
  assert.equal(codigo, "signup_disabled");
  await pagina.cerrar();
});

test("La demostración muestra ejemplos y no deja guardar", async () => {
  const pagina = await dispositivo();
  await pagina.ir("viajes.html?demo");
  assert.ok(await pagina.isVisible(".cartel-demo"));
  assert.ok(await pagina.locator("#lista-ofrece .viaje").count() > 0);
  await assert.rejects(pagina.evaluate(() => Publicaciones.responder("x")), /no se guarda/);
  await pagina.cerrar();
});
