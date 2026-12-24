#!/usr/bin/env bash
# Comprueba que muchos pedidos al mismo tiempo no superen los lugares ni el cupo.
#
# Crea cuentas y publicaciones de verdad: solo para una copia local, nunca para
# el proyecto publicado.
#
#   DB="postgresql://postgres:postgres@127.0.0.1:54322/postgres" bash supabase/pruebas/simultaneas.sh
set -euo pipefail

case "${DB:?Falta la dirección de la base local}" in
  *127.0.0.1*|*localhost*|*/tmp*) ;;
  *) echo "Esta prueba es solo para una base local."; exit 1 ;;
esac

consulta() { psql "$DB" -v ON_ERROR_STOP=1 -qAt -c "$1"; }
# Corre una orden como la persona número $1. Los rechazos esperados no la detienen.
como() {
  psql "$DB" -qAt -c "begin; select set_config('request.jwt.claims', '{\"sub\": \"$(id "$1")\", \"role\": \"authenticated\"}', true), set_config('request.jwt.claim.sub', '$(id "$1")', true); set local role authenticated; $2; commit" 2>/dev/null | tail -1 || true
}
id() { printf '10000000-0000-4000-8000-%012d' "$1"; }

for n in $(seq 0 20); do
  consulta "insert into auth.users (id, aud, role, email, raw_user_meta_data) values ('$(id "$n")', 'authenticated', 'authenticated', 'simultanea-$n@ejemplo.invalid',
    '{\"registro\": {\"nombre\": \"Prueba\", \"apellido\": \"Local\", \"zona\": \"El Mollar\", \"mayor_de_edad\": true, \"terminos\": \"2026-12-24\", \"privacidad\": \"2026-12-24\"}}') on conflict do nothing"
done

probar() {
  local nombre=$1 publicacion=$2 esperado=$3 total
  for n in $(seq 1 20); do como "$n" "select public.responder('$publicacion')" >/dev/null & done; wait
  # Quien publicó acepta todas a la vez, y dos veces cada una.
  for solicitud in $(consulta "select id from public.solicitudes, generate_series(1, 2) where publicacion_id = '$publicacion' order by random()"); do
    como 0 "select public.resolver_solicitud('$solicitud', 'aceptada')" >/dev/null &
  done; wait
  total=$(consulta "select coalesce(sum(cantidad), 0) from public.solicitudes where publicacion_id = '$publicacion' and estado = 'aceptada'")
  echo "$nombre: $total de $esperado"
  [ "$total" = "$esperado" ] || { echo "FALLA"; exit 1; }
}

viaje=$(como 0 "select public.publicar('viajes', jsonb_build_object('tipo', 'ofrece', 'origen', 'El Mollar', 'destino', 'Salta', 'fecha', current_date + 2, 'hora', '08:00', 'lugares', 3, 'equipaje', 'mano'))")
probar "Viaje con 3 lugares y 20 pedidos" "$viaje" 3
ayuda=$(como 0 "select public.publicar('ayuda', '{\"tipo\": \"necesita\", \"categoria\": \"mandados\", \"titulo\": \"Prueba\", \"descripcion\": \"Prueba\", \"zona\": \"El Mollar\"}')")
probar "Ayuda con 20 ofrecimientos" "$ayuda" 1
actividad=$(como 0 "select public.publicar('actividades', jsonb_build_object('modalidad', 'encuentro', 'categoria', (select min(id) from public.categorias where modulo = 'actividades'), 'titulo', 'Prueba', 'descripcion', 'Prueba', 'organizador', 'Prueba', 'fecha', current_date + 2, 'desde', '09:00', 'hasta', '11:00', 'zona', 'El Mollar', 'cupo', 7, 'publico', 'adultos'))")
probar "Actividad con cupo 7 y 20 inscripciones" "$actividad" 7

# La misma persona aprieta el botón muchas veces.
for _ in $(seq 1 10); do como 1 "select public.publicar('viajes', '{}')" >/dev/null & done
otro=$(como 0 "select public.publicar('viajes', jsonb_build_object('tipo', 'ofrece', 'origen', 'El Mollar', 'destino', 'Cerrillos', 'fecha', current_date + 2, 'hora', '08:00', 'lugares', 6, 'equipaje', 'mano'))")
for _ in $(seq 1 15); do como 1 "select public.responder('$otro')" >/dev/null & done; wait
[ "$(consulta "select count(*) from public.solicitudes where publicacion_id = '$otro'")" = 1 ] && echo "Quince toques al mismo botón: 1 solicitud" || { echo "FALLA"; exit 1; }
