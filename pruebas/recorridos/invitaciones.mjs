// Sumar a alguien de a uno, con el registro general cerrado.

import { test } from "node:test";
import assert from "node:assert/strict";
import { COMPUTADORA, CONTRASENA, direccion, dispositivo, foto, ingresar, persona, sql } from "../navegador.mjs";

const INVALIDO = "0".repeat(64);

// El navegador anota como error toda respuesta que no sea 2xx.
const sinRechazos = (errores) => errores.filter((error) => !/status of 40\d/.test(error));

async function completar(pagina, { nombre, correo }) {
  await pagina.fill("#invitacion-nombre", nombre);
  await pagina.fill("#invitacion-apellido", "Prueba");
  await pagina.fill("#invitacion-correo", correo);
  await pagina.fill("#invitacion-correo-2", correo);
  await pagina.fill("#invitacion-contrasena", CONTRASENA);
  await pagina.selectOption("#invitacion-zona", "El Mollar");
  for (const casilla of await pagina.locator("#form-invitacion [type=checkbox]").all()) await casilla.check();
}

// Crea la invitación desde el panel y copia el enlace, como para mandarlo.
async function invitar(administra, para, emprendimiento) {
  await administra.goto("about:blank");
  await administra.ir("admin.html#invitaciones");
  await administra.fill("[data-medida=invitar] [name=para]", para);
  if (emprendimiento) await administra.selectOption("[data-medida=invitar] [name=emprendimiento]", { label: emprendimiento });
  await administra.click("[data-medida=invitar] [type=submit]");
  await administra.click("[data-copiar-enlace]");
  await administra.getByText("Enlace copiado").waitFor();
  const enlace = await administra.evaluate(() => navigator.clipboard.readText());
  assert.ok(enlace.startsWith(direccion("cuenta.html#invitacion=")), enlace);
  const whatsapp = await administra.getAttribute("#invitacion-nueva a", "href");
  assert.ok(whatsapp.startsWith("https://wa.me/?text=") && decodeURIComponent(whatsapp).includes(enlace));
  return enlace.replace(direccion(), "");
}

test("Preparar una ficha, invitar, sumarse, autorizar, aprobar y recibir una consulta", async () => {
  const administra = await ingresar(await persona("Teresa", { rol: "administrador" }), COMPUTADORA);
  await administra.ir("publicar-emprendimiento.html?preparar");
  assert.ok(await administra.isHidden("#titulo-privados"));
  await administra.fill("#nombre", "Tejidos de Ulises");
  await administra.selectOption("#categoria", "comercios");
  await administra.fill("#resumen", "Mantas y ponchos a mano");
  await administra.setInputFiles("#imagen", await foto(administra));
  await administra.click("#enviar-solicitud");
  await administra.waitForURL(/admin\.html#invitaciones/);
  const enlace = await invitar(administra, "Ulises", "Tejidos de Ulises");

  const invitado = await dispositivo();
  await invitado.ir(enlace);
  await invitado.waitForSelector("#form-invitacion:not([hidden])");
  assert.match(await invitado.innerText("#texto-invitacion"), /Tejidos de Ulises/);
  const correo = `ulises-${process.pid}@ejemplo.invalid`;
  await completar(invitado, { nombre: "Ulises", correo });
  await invitado.fill("#invitacion-correo-2", "otro@ejemplo.invalid");
  await invitado.click("#form-invitacion [type=submit]");
  await invitado.getByText("Los dos correos no coinciden").waitFor();
  await invitado.fill("#invitacion-correo-2", correo);
  await invitado.click("#form-invitacion [type=submit]");
  await invitado.waitForURL(/publicar-emprendimiento\.html\?id=tejidos-de-ulises/);
  await invitado.waitForSelector(".vista-previa img");
  assert.match(await invitado.innerText("#estado-solicitud"), /preparó esta ficha/);

  const ficha = administra.locator(".tarjeta-admin", { hasText: "Tejidos de Ulises" });
  await administra.goto("about:blank");
  await administra.ir("admin.html#emprendimientos");
  await ficha.getByText("Sin autorizar", { exact: true }).waitFor();
  assert.equal(await ficha.locator("[data-aprobar]").count(), 0, "no se aprueba antes de que la autorice");

  await invitado.fill("#resumen", "Mantas y ponchos de lana, a mano");
  await invitado.fill("#responsable", "Ulises Prueba");
  await invitado.fill("#contacto", correo);
  await invitado.check("[name=autorizacion]");
  await invitado.click("#enviar-solicitud");
  await invitado.waitForSelector('a[href="perfil.html#emprendimientos"]');
  await invitado.ir("perfil.html");
  assert.match(await invitado.innerText("#tarjeta-perfil"), /sin (comprobar|confirmar)/i);

  await administra.goto("about:blank");
  await administra.ir("admin.html#emprendimientos");
  await ficha.locator("[data-aprobar]").click();
  await ficha.getByText("Publicado", { exact: true }).waitFor();

  const vecina = await ingresar(await persona("Vera"));
  await vecina.ir("emprendimiento.html?id=tejidos-de-ulises");
  assert.match(await vecina.innerText("#ficha"), /de lana, a mano/);
  await vecina.click(".contactar > summary");
  await vecina.fill("#consulta", "¿Tenés ponchos?");
  await vecina.click("[data-escribir] [type=submit]");
  await vecina.waitForSelector(".mensaje--propio");
  await invitado.ir("mensajes.html");
  assert.match(await invitado.innerText("#lista-conversaciones"), /Tenés ponchos/);

  // El mismo enlace ya no sirve, y con una sesión abierta no se usa por error.
  await invitado.goto("about:blank");
  await invitado.ir(enlace);
  await invitado.click("#salir-invitacion");
  await invitado.getByText("ya se usó").waitFor();
  assert.ok(await invitado.isHidden("#form-invitacion"));
  await administra.goto("about:blank");
  await administra.ir("admin.html#invitaciones");
  await administra.locator("li.tarjeta-admin", { hasText: "Ulises" }).getByText("Usada", { exact: true }).waitFor();

  assert.deepEqual([...administra.errores, ...sinRechazos(invitado.errores), ...vecina.errores], []);
  await Promise.all([administra.cerrar(), invitado.cerrar(), vecina.cerrar()]);
});

test("Invitar solo una cuenta, con un correo repetido y anulando otra", async () => {
  const administra = await ingresar(await persona("Wanda", { rol: "administrador" }));
  const yaEsta = await persona("Ximena");
  const enlace = await invitar(administra, "Yamila");
  const invitada = await dispositivo();
  await invitada.ir(enlace);
  await invitada.waitForSelector("#form-invitacion:not([hidden])");
  await completar(invitada, { nombre: "Yamila", correo: yaEsta.correo });
  await invitada.click("#form-invitacion [type=submit]");
  await invitada.getByText("Ese correo ya tiene una cuenta").waitFor();
  const correo = `yamila-${process.pid}@ejemplo.invalid`;
  await invitada.fill("#invitacion-correo", correo);
  await invitada.fill("#invitacion-correo-2", correo);
  await invitada.click("#form-invitacion [type=submit]");
  await invitada.waitForURL(/perfil\.html/);
  await invitada.getByText("Tu cuenta está lista").waitFor();

  const otro = await invitar(administra, "Zoe de prueba");
  await administra.locator("li.tarjeta-admin", { hasText: "Zoe de prueba" }).locator("[data-anular]").click();
  await administra.locator("li.tarjeta-admin", { hasText: "Zoe de prueba" }).waitFor({ state: "detached" });
  const tarde = await dispositivo();
  await tarde.ir(otro);
  await tarde.getByText("Esta invitación venció").waitFor();
  assert.deepEqual([...administra.errores, ...sinRechazos(invitada.errores), ...sinRechazos(tarde.errores)], []);
  await Promise.all([administra.cerrar(), invitada.cerrar(), tarde.cerrar()]);
});

test("Sin una invitación válida no se crea ninguna cuenta", async () => {
  const pagina = await dispositivo();
  await pagina.ir("cuenta.html");
  const antes = sql("select count(*) from auth.users where email like 'intruso%'");
  const respuestas = await pagina.evaluate(async (codigos) => {
    const cuenta = { correo: "intruso@ejemplo.invalid", contrasena: "una-clave-de-prueba", registro: { nombre: "Intruso", apellido: "Prueba" } };
    return Promise.all(codigos.map((codigo) => Cuenta.usarInvitacion(codigo, cuenta).then(() => "creada", (error) => error.message)));
  }, [INVALIDO, "", null, { a: 1 }, "' or true --"]);
  for (const respuesta of respuestas) assert.match(respuesta, /Esta invitación venció/);
  assert.equal(antes, "0");
  assert.equal(sql("select count(*) from auth.users where email like 'intruso%'"), "0");
  await pagina.cerrar();
});
