// Crea la cuenta de quien recibió una invitación, con el registro general cerrado.
//
// Es pública a propósito: lo que autoriza es el código del enlace, que sirve una
// sola vez. Acá se muestra la invitación y se pide la cuenta. Si el código vale o
// no lo decide la base, en la misma operación en la que se crea la cuenta
// (supabase/migrations/20261224000900_alta_acompanada.sql).
//
// La contraseña pasa por acá hacia Supabase Auth. No se guarda ni se escribe en
// los registros, igual que el resto de lo que llega.
//
// Las claves las pone Supabase en el entorno: no hay ninguna en este archivo.

const URL_SUPABASE = Deno.env.get("SUPABASE_URL")!;
const CLAVE = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// Cualquier página puede llamarla: sin el código no hace nada y no usa cookies.
const CABECERAS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
  "access-control-allow-methods": "POST",
  "cache-control": "no-store",
};

const INVALIDA = "Esta invitación venció, se anuló o ya se usó. Pedile otra a quien te la mandó.";
const ERRORES: Record<string, string> = {
  email_exists: "Ese correo ya tiene una cuenta. Ingresá con ella y avisale a quien te invitó.",
  weak_password: "Elegí una contraseña más larga o menos común.",
  email_address_invalid: "Revisá el correo: no parece válido.",
  validation_failed: "Revisá el correo: no parece válido.",
};

const responder = (estado: number, datos: unknown) => Response.json(datos, { status: estado, headers: CABECERAS });

function pedir(ruta: string, datos: unknown) {
  return fetch(`${URL_SUPABASE}${ruta}`, {
    method: "POST",
    headers: { apikey: CLAVE, authorization: `Bearer ${CLAVE}`, "content-type": "application/json" },
    body: JSON.stringify(datos),
  });
}

async function atender(pedido: Request) {
  const cuerpo = await pedido.text();
  if (cuerpo.length > 4000) return responder(413, { error: "Hay demasiados datos." });
  let datos;
  try {
    datos = JSON.parse(cuerpo);
  } catch {
    return responder(400, { error: "No entendimos el pedido." });
  }
  const { codigo, correo, contrasena, registro } = datos ?? {};
  if (typeof codigo !== "string" || !/^[0-9a-f]{64}$/.test(codigo)) return responder(404, { error: INVALIDA });

  const consulta = await pedir("/rest/v1/rpc/invitacion_vigente", { p_codigo: codigo });
  if (!consulta.ok) throw new Error(`invitacion_vigente: ${consulta.status}`);
  const invitacion = await consulta.json();
  if (!invitacion) return responder(404, { error: INVALIDA });
  if (correo === undefined) return responder(200, { emprendimiento: invitacion.emprendimiento });

  if (typeof correo !== "string" || typeof contrasena !== "string" || typeof registro !== "object" || !registro) {
    return responder(400, { error: "Faltan datos." });
  }
  if (contrasena.length < 8 || new TextEncoder().encode(contrasena).length > 72) {
    return responder(400, { error: "La contraseña tiene que tener entre 8 y 72 caracteres." });
  }
  const { nombre, apellido, zona, mayor_de_edad, terminos, privacidad } = registro;
  const alta = await pedir("/auth/v1/admin/users", {
    email: correo.trim(),
    password: contrasena,
    // Sin esto no podría ingresar. La base recuerda que ese correo no se comprobó.
    email_confirm: true,
    user_metadata: { registro: { nombre, apellido, zona, mayor_de_edad, terminos, privacidad, invitacion: codigo } },
  });
  if (!alta.ok) {
    const problema = await alta.json().catch(() => ({}));
    const clave = problema.error_code || problema.code;
    console.error("No se creó la cuenta", alta.status, clave);
    return responder(400, { error: ERRORES[clave] || "No pudimos crear la cuenta. Revisá los datos y probá otra vez." });
  }
  return responder(200, { emprendimiento_id: invitacion.emprendimiento_id });
}

Deno.serve(async (pedido) => {
  if (pedido.method === "OPTIONS") return new Response(null, { status: 204, headers: CABECERAS });
  if (pedido.method !== "POST") return responder(405, { error: "No entendimos el pedido." });
  try {
    return await atender(pedido);
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Error");
    return responder(500, { error: "Algo salió mal. Probá otra vez." });
  }
});
