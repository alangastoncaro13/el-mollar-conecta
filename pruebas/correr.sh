#!/usr/bin/env bash
# Corre todas las pruebas en una copia local, creada desde cero.
#
#   cd pruebas && npm install && npx playwright install chromium && npm test
#
# Hace falta Docker, Node 22 y psql. Nunca toca el proyecto publicado.
set -euo pipefail
cd "$(dirname "$0")"
export SUPABASE_TELEMETRY_DISABLED=1 DO_NOT_TRACK=1

if npx supabase status >/dev/null 2>&1; then
  npx supabase db reset --local >/dev/null
else
  npx supabase start -x studio,realtime,logflare,vector,imgproxy,postgres-meta,supavisor >/dev/null
fi
ESTADO_LOCAL=$(npx supabase status -o json 2>/dev/null)
export ESTADO_LOCAL
DB=$(node -p 'JSON.parse(process.env.ESTADO_LOCAL).DB_URL')
export DB

echo "== Archivos"
for archivo in ../js/*.js ./*.mjs recorridos/*.mjs; do node --check "$archivo"; done
node version.mjs --revisar
echo "Sin errores de sintaxis; sw.js al día"

echo "== Permisos y reglas de la base"
if ! registro=$(psql "$DB" -v ON_ERROR_STOP=1 -f ../supabase/pruebas/seguridad.sql 2>&1); then
  tail -5 <<<"$registro"
  exit 1
fi
echo "$(grep -c 'bien:' <<<"$registro") comprobaciones correctas"

echo "== Pedidos simultáneos"
bash ../supabase/pruebas/simultaneas.sh

echo "== Recorridos en el navegador"
node --test --test-concurrency=3 --test-reporter=spec "recorridos/*.mjs"
