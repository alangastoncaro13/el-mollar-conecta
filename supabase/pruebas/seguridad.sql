-- Comprueba los permisos de cuentas y perfiles. Se puede correr en el editor
-- SQL de Supabase: crea dos cuentas de prueba, intenta lo que no debería poder
-- hacerse y deshace todo al final. Si algo falla, se detiene con un error.

begin;

create function pg_temp.entrar(cuenta uuid, hace interval default '1 minute', metodo text default 'password') returns void
language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', cuenta, 'role', 'authenticated',
    'amr', json_build_array(json_build_object('method', metodo, 'timestamp', extract(epoch from now() - hace)::bigint))
  )::text, true), set_config('request.jwt.claim.sub', cuenta::text, true);
$$;

-- Corre una orden que tiene que fallar.
create function pg_temp.rechaza(orden text, prueba text) returns void
language plpgsql as $$
begin
  begin
    execute orden;
  exception when others then
    raise notice 'bien: % (%)', prueba, sqlerrm;
    return;
  end;
  raise exception 'FALLA: se pudo %', prueba;
end;
$$;

-- Corre una orden que no tiene que afectar ninguna fila.
create function pg_temp.sin_efecto(orden text, prueba text) returns void
language plpgsql as $$
declare filas integer;
begin
  execute orden;
  get diagnostics filas = row_count;
  if filas <> 0 then raise exception 'FALLA: se pudo %', prueba; end if;
  raise notice 'bien: %', prueba;
end;
$$;

create function pg_temp.verifica(correcto boolean, prueba text) returns void
language plpgsql as $$
begin
  if correcto is not true then raise exception 'FALLA: %', prueba; end if;
  raise notice 'bien: %', prueba;
end;
$$;

insert into auth.users (id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated', 'prueba-a@ejemplo.invalid',
   '{"registro": {"nombre": "Ana", "apellido": "Prueba", "telefono": "387 000 0000", "zona": "El Mollar", "mayor_de_edad": true, "terminos": "2026-12-23", "privacidad": "2026-12-23", "rol": "administrador"}}'),
  ('00000000-0000-4000-8000-00000000000b', 'authenticated', 'authenticated', 'prueba-b@ejemplo.invalid',
   '{"registro": {"nombre": "Beto", "apellido": "Ejemplo", "zona": "El Mollar", "mayor_de_edad": true, "terminos": "2026-12-23", "privacidad": "2026-12-23"}}');

select pg_temp.verifica((select rol = 'usuario' from public.roles_usuario where usuario_id = '00000000-0000-4000-8000-00000000000a'),
  'pedir un rol al registrarse no lo asigna');
select pg_temp.verifica((select not raw_user_meta_data ? 'registro' from auth.users where id = '00000000-0000-4000-8000-00000000000a'),
  'los datos del registro no quedan en la credencial');
select pg_temp.rechaza($$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'prueba-c@ejemplo.invalid',
  '{"registro": {"nombre": "Caro", "apellido": "Prueba", "zona": "El Mollar", "terminos": "2026-12-23", "privacidad": "2026-12-23"}}')$$, 'registrarse sin declarar la mayoría de edad');
select pg_temp.rechaza($$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'prueba-c@ejemplo.invalid',
  '{"registro": {"nombre": "Caro", "apellido": "Prueba", "zona": "El Mollar", "mayor_de_edad": true}}')$$, 'registrarse sin aceptar los documentos');

-- Una visita, sin cuenta
set local role anon;
select pg_temp.rechaza('select * from public.perfiles', 'leer perfiles sin cuenta');
select pg_temp.rechaza('select * from public.datos_privados', 'leer datos privados sin cuenta');
select pg_temp.rechaza('select * from public.roles_usuario', 'leer roles sin cuenta');
select pg_temp.rechaza('select public.eliminar_mi_cuenta()', 'eliminar cuentas sin cuenta');
select pg_temp.verifica((select nombre_visible = 'Beto' and inicial_apellido = 'E' and zona is null and creado_en is null
  from public.perfiles_visibles(array['00000000-0000-4000-8000-00000000000b']::uuid[])), 'sin cuenta se ve solo el nombre y la inicial');
reset role;

-- Ana, con cuenta
select pg_temp.entrar('00000000-0000-4000-8000-00000000000a');
set local role authenticated;
select pg_temp.verifica((select count(*) = 1 from public.perfiles), 'cada persona lee solo su perfil completo');
select pg_temp.verifica((select count(*) = 1 and min(apellido) = 'Prueba' from public.datos_privados), 'cada persona lee solo sus datos privados');
select pg_temp.verifica((select zona = 'El Mollar' from public.perfiles_visibles(array['00000000-0000-4000-8000-00000000000b']::uuid[])), 'con cuenta se ve lo que la otra persona permite');
select pg_temp.sin_efecto($$update public.perfiles set nombre_visible = 'Otro' where id = '00000000-0000-4000-8000-00000000000b'$$, 'cambiar un perfil ajeno');
select pg_temp.sin_efecto($$update public.datos_privados set telefono = '000000' where usuario_id = '00000000-0000-4000-8000-00000000000b'$$, 'cambiar datos privados ajenos');
select pg_temp.sin_efecto($$update public.preferencias_privacidad set perfil_para = 'todos' where usuario_id = '00000000-0000-4000-8000-00000000000b'$$, 'cambiar preferencias ajenas');
select pg_temp.rechaza($$update public.roles_usuario set rol = 'administrador'$$, 'cambiarse el rol');
select pg_temp.rechaza($$insert into public.roles_usuario (usuario_id, rol) values (auth.uid(), 'administrador')$$, 'crearse un rol');
select pg_temp.rechaza($$select public.asignar_rol(auth.uid(), 'administrador')$$, 'asignarse la administración con la función');
select pg_temp.rechaza($$select privado.crear_vecino(auth.uid(), '{}')$$, 'usar funciones internas');
select pg_temp.rechaza($$update public.perfiles set residencia_verificada_en = now()$$, 'marcarse como vecino verificado');
select pg_temp.rechaza($$update public.perfiles set creado_en = now()$$, 'cambiar la fecha de incorporación');
select pg_temp.rechaza($$delete from public.perfiles$$, 'borrar perfiles directamente');
select pg_temp.rechaza($$insert into public.aceptaciones (usuario_id, documento, version) values (auth.uid(), 'terminos', '2026-12-23')$$, 'inventar aceptaciones');
select pg_temp.rechaza($$update public.perfiles set presentacion = 'Llamame al 387 123 4567'$$, 'publicar un teléfono en la presentación');
select pg_temp.rechaza($$update public.perfiles set foto = '00000000-0000-4000-8000-00000000000b/00000000-0000-4000-8000-000000000000.webp'$$, 'usar la foto de otra persona');
select pg_temp.rechaza($$insert into storage.objects (bucket_id, name) values ('avatares', '00000000-0000-4000-8000-00000000000b/00000000-0000-4000-8000-000000000000.webp')$$, 'subir archivos a la carpeta de otra persona');
select pg_temp.verifica((select not public.es_administrador() and not public.tiene_permiso('ver_reportes')), 'una cuenta común no modera');
update public.perfiles set presentacion = 'Me gusta la huerta' where id = auth.uid();
update public.datos_privados set apellido = 'Zárate' where usuario_id = auth.uid();
select pg_temp.verifica((select presentacion = 'Me gusta la huerta' and inicial_apellido = 'Z' from public.perfiles), 'cada persona edita su perfil y la inicial sigue al apellido');
reset role;

-- Roles
update public.roles_usuario set rol = 'administrador' where usuario_id = '00000000-0000-4000-8000-00000000000a';
set local role authenticated;
select public.asignar_rol('00000000-0000-4000-8000-00000000000b', 'moderador', '{ver_reportes}');
select pg_temp.verifica((select count(*) = 1 from public.datos_privados), 'la administración no lee datos privados ajenos');
select pg_temp.entrar('00000000-0000-4000-8000-00000000000b');
select pg_temp.verifica((select public.tiene_permiso('ver_reportes') and not public.tiene_permiso('suspender_cuentas')), 'un moderador tiene solo los permisos asignados');
select pg_temp.rechaza($$select public.asignar_rol(auth.uid(), 'administrador')$$, 'pasar de moderación a administración por su cuenta');

-- Eliminación
select pg_temp.entrar('00000000-0000-4000-8000-00000000000b', '10 minutes');
select pg_temp.rechaza('select public.eliminar_mi_cuenta()', 'eliminar la cuenta sin escribir la contraseña de nuevo');
select pg_temp.entrar('00000000-0000-4000-8000-00000000000b', '1 minute', 'otp');
select pg_temp.rechaza('select public.eliminar_mi_cuenta()', 'eliminar la cuenta con un enlace del correo');
select pg_temp.entrar('00000000-0000-4000-8000-00000000000b');
select public.eliminar_mi_cuenta();
reset role;
select pg_temp.verifica((select count(*) = 0 from auth.users where id = '00000000-0000-4000-8000-00000000000b')
  and (select count(*) = 0 from public.perfiles where id = '00000000-0000-4000-8000-00000000000b')
  and (select count(*) = 0 from public.datos_privados where usuario_id = '00000000-0000-4000-8000-00000000000b')
  and (select count(*) = 0 from public.aceptaciones where usuario_id = '00000000-0000-4000-8000-00000000000b'), 'eliminar la cuenta borra todos sus datos');
select pg_temp.verifica((select count(*) = 1 from auth.users where id = '00000000-0000-4000-8000-00000000000a'), 'las demás cuentas siguen igual');
select pg_temp.verifica((select bool_and(relrowsecurity) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'), 'todas las tablas públicas tienen RLS');

rollback;
