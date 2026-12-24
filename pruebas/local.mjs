// Datos de la copia local de Supabase. Los informa la CLI y son iguales en
// cualquier computadora: no son las claves del proyecto publicado.

import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const estado = JSON.parse(process.env.ESTADO_LOCAL || execFileSync("npx", ["supabase", "status", "-o", "json"], {
  cwd: fileURLToPath(new URL(".", import.meta.url)), encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
}));

export const { API_URL: API, DB_URL: BASE, PUBLISHABLE_KEY: CLAVE_PUBLICA, SECRET_KEY: CLAVE_SECRETA } = estado;
export const CORREOS = estado.MAILPIT_URL || estado.INBUCKET_URL;

for (const direccion of [API, BASE]) {
  if (!["127.0.0.1", "localhost"].includes(new URL(direccion).hostname)) throw new Error("Las pruebas son solo para una copia local.");
}
