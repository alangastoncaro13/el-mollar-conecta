-- Comprueba los permisos de cuentas, publicaciones, mensajes y moderación. Se puede correr en el editor
-- SQL de Supabase: crea cuentas de prueba, intenta lo que no debería poder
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
   '{"registro": {"nombre": "Ana", "apellido": "Prueba", "telefono": "387 000 0000", "zona": "El Mollar", "mayor_de_edad": true, "terminos": "2026-12-24", "privacidad": "2026-12-24", "rol": "administrador"}}'),
  ('00000000-0000-4000-8000-00000000000b', 'authenticated', 'authenticated', 'prueba-b@ejemplo.invalid',
   '{"registro": {"nombre": "Beto", "apellido": "Ejemplo", "zona": "El Mollar", "mayor_de_edad": true, "terminos": "2026-12-24", "privacidad": "2026-12-24"}}');

select pg_temp.verifica((select rol = 'usuario' from public.roles_usuario where usuario_id = '00000000-0000-4000-8000-00000000000a'),
  'pedir un rol al registrarse no lo asigna');
select pg_temp.verifica((select not raw_user_meta_data ? 'registro' from auth.users where id = '00000000-0000-4000-8000-00000000000a'),
  'los datos del registro no quedan en la credencial');
select pg_temp.rechaza($$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'prueba-c@ejemplo.invalid',
  '{"registro": {"nombre": "Caro", "apellido": "Prueba", "zona": "El Mollar", "terminos": "2026-12-24", "privacidad": "2026-12-24"}}')$$, 'registrarse sin declarar la mayoría de edad');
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
select pg_temp.rechaza($$insert into public.aceptaciones (usuario_id, documento, version) values (auth.uid(), 'terminos', '2026-12-24')$$, 'inventar aceptaciones');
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
-- Módulos: Ana administra. Caro publica, Dani y Eva participan y Fede mira.
insert into auth.users (id, aud, role, email, raw_user_meta_data)
select ('00000000-0000-4000-8000-00000000000' || letra)::uuid, 'authenticated', 'authenticated', 'prueba-' || letra || '@ejemplo.invalid',
  jsonb_build_object('registro', jsonb_build_object('nombre', nombre, 'apellido', 'Prueba', 'zona', 'El Mollar', 'mayor_de_edad', true, 'terminos', '2026-12-24', 'privacidad', '2026-12-24'))
from (values ('c', 'Caro'), ('d', 'Dani'), ('e', 'Eva'), ('f', 'Fede')) v(letra, nombre);

-- Para no repetir los identificadores.
create function pg_temp.soy(letra text) returns void language sql as $$
  select pg_temp.entrar(('00000000-0000-4000-8000-00000000000' || letra)::uuid);
$$;
create function pg_temp.guardar(clave text, valor anyelement) returns void language sql as $$
  select set_config('prueba.' || clave, valor::text, true);
$$;
create function pg_temp.dato(clave text) returns uuid language sql as $$ select current_setting('prueba.' || clave)::uuid $$;
create function pg_temp.viaje(lugares integer) returns jsonb language sql as $$
  select jsonb_build_object('tipo', 'ofrece', 'origen', 'El Mollar', 'destino', 'Salta', 'fecha', current_date + 2, 'hora', '08:00', 'lugares', lugares, 'equipaje', 'mano');
$$;
create function pg_temp.actividad(cupo integer) returns jsonb language sql as $$
  select jsonb_build_object('modalidad', 'encuentro', 'categoria', (select min(id) from public.categorias where modulo = 'actividades'), 'titulo', 'Caminata de prueba',
    'descripcion', 'Una vuelta por el barrio', 'organizador', 'Vecinos', 'fecha', current_date + 2, 'desde', '09:00', 'hasta', '11:00', 'zona', 'El Mollar', 'cupo', cupo, 'publico', 'adultos');
$$;

set local role anon;
select pg_temp.soy('0');
select set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.sub', '', true);
select pg_temp.verifica((select count(*) = 3 from public.emprendimientos_publicos()), 'sin cuenta se ve el directorio');
select pg_temp.verifica((select count(*) >= 0 from public.publicaciones_de('viajes')), 'sin cuenta se ven las publicaciones');
select pg_temp.rechaza($$select public.publicar('viajes', pg_temp.viaje(1))$$, 'publicar sin cuenta');
select pg_temp.rechaza('select public.admin_resumen()', 'abrir el panel sin cuenta');
select pg_temp.rechaza('select * from public.' || t, 'leer sin cuenta la tabla ' || t) from unnest(array['publicaciones', 'solicitudes', 'conversaciones',
  'mensajes', 'reportes', 'emprendimientos_internos', 'registro_moderacion', 'notificaciones', 'puntos_encuentro', 'configuracion']) t;
reset role;

-- Viajes: lugares
select pg_temp.soy('c');
set local role authenticated;
select pg_temp.rechaza('select * from public.' || t, 'leer con cuenta la tabla ' || t) from unnest(array['publicaciones', 'solicitudes', 'conversaciones',
  'participantes', 'mensajes', 'reportes', 'emprendimientos_internos', 'registro_moderacion', 'puntos_encuentro', 'configuracion']) t;
select pg_temp.guardar('viaje', public.publicar('viajes', pg_temp.viaje(2)));
select pg_temp.rechaza($$select public.publicar('viajes', pg_temp.viaje(2) || '{"observaciones": "Llamame al 387 123 4567"}')$$, 'publicar un teléfono');
select pg_temp.rechaza($$select public.publicar('viajes', pg_temp.viaje(2) || jsonb_build_object('fecha', current_date - 1))$$, 'publicar un viaje pasado');
select pg_temp.rechaza($$select public.publicar('viajes', pg_temp.viaje(9))$$, 'ofrecer más lugares de los posibles');
select pg_temp.rechaza($$select public.responder(pg_temp.dato('viaje'))$$, 'pedir lugar en el propio viaje');
select pg_temp.soy('d');
select pg_temp.rechaza($$select public.publicar('viajes', pg_temp.viaje(3), pg_temp.dato('viaje'))$$, 'editar una publicación ajena');
select pg_temp.rechaza($$select public.cambiar_estado(pg_temp.dato('viaje'), 'cancelado')$$, 'cancelar una publicación ajena');
select pg_temp.rechaza($$select public.archivar_publicacion(pg_temp.dato('viaje'), true)$$, 'archivar una publicación ajena');
select pg_temp.rechaza($$select public.eliminar_publicacion(pg_temp.dato('viaje'))$$, 'eliminar una publicación ajena');
select pg_temp.rechaza($$select public.responder(pg_temp.dato('viaje'), 3)$$, 'pedir más lugares de los que hay');
select pg_temp.rechaza($$select public.responder(pg_temp.dato('viaje'), 0)$$, 'pedir cero lugares');
select pg_temp.guardar('pedido_d', public.responder(pg_temp.dato('viaje'), 2));
select pg_temp.rechaza($$select public.responder(pg_temp.dato('viaje'), 1)$$, 'pedir dos veces');
select pg_temp.rechaza($$select public.resolver_solicitud(pg_temp.dato('pedido_d'), 'aceptada')$$, 'aceptarse la propia solicitud');
select pg_temp.rechaza($$select public.iniciar_conversacion('Hola', pg_temp.dato('viaje'))$$, 'escribir antes de que acepten');
select pg_temp.soy('e');
select pg_temp.guardar('pedido_e', public.responder(pg_temp.dato('viaje'), 1));
select pg_temp.verifica((select jsonb_array_length(f -> 'solicitudes') = 1 and f -> 'cantidades' ->> 'pendiente' = '3' from public.publicaciones_de('viajes', pg_temp.dato('viaje')) f),
  'quien pide ve su solicitud y no las demás');
select pg_temp.rechaza($$select public.cancelar_solicitud(pg_temp.dato('pedido_d'))$$, 'cancelar la solicitud de otra persona');
select pg_temp.soy('c');
select pg_temp.verifica((select jsonb_array_length(f -> 'solicitudes') = 2 from public.publicaciones_de('viajes', pg_temp.dato('viaje')) f), 'quien publica ve todas las solicitudes');
select pg_temp.verifica((select count(*) = 2 from public.notificaciones where tipo = 'solicitud'), 'quien publica recibe un aviso por cada solicitud');
select public.resolver_solicitud(pg_temp.dato('pedido_d'), 'aceptada');
select pg_temp.rechaza($$select public.resolver_solicitud(pg_temp.dato('pedido_e'), 'aceptada')$$, 'confirmar más pasajeros que lugares');
select pg_temp.rechaza($$select public.publicar('viajes', pg_temp.viaje(1), pg_temp.dato('viaje'))$$, 'bajar los lugares por debajo de los confirmados');
select public.publicar('viajes', pg_temp.viaje(2) || '{"observaciones": "Salgo puntual"}', pg_temp.dato('viaje'));
select pg_temp.soy('d');
select pg_temp.verifica((select count(*) = 1 from public.notificaciones where tipo = 'respuesta') and (select count(*) = 1 from public.notificaciones where tipo = 'cambio'), 'llegan los avisos de aceptación y de cambios');
select public.cancelar_solicitud(pg_temp.dato('pedido_d'));
select pg_temp.soy('c');
select public.resolver_solicitud(pg_temp.dato('pedido_e'), 'aceptada');
select pg_temp.verifica((select f -> 'cantidades' ->> 'aceptada' = '1' from public.publicaciones_de('viajes', pg_temp.dato('viaje')) f), 'cancelar libera los lugares');

-- Mensajes
select pg_temp.guardar('charla', public.iniciar_conversacion('Nos vemos en la entrada', pg_temp.dato('viaje'), null, '00000000-0000-4000-8000-00000000000e'));
select pg_temp.soy('e');
select pg_temp.verifica((public.pendientes() ->> 'mensajes')::integer = 1, 'un mensaje sin leer se cuenta');
select pg_temp.verifica((select count(*) = 1 from public.mensajes_de(pg_temp.dato('charla'))), 'quien participa lee la conversación');
select pg_temp.verifica((public.pendientes() ->> 'mensajes')::integer = 0, 'al leer deja de estar pendiente');
select pg_temp.verifica(public.iniciar_conversacion('Dale, gracias', pg_temp.dato('viaje')) = pg_temp.dato('charla'), 'se retoma la misma conversación');
select pg_temp.soy('f');
select pg_temp.rechaza($$select public.mensajes_de(pg_temp.dato('charla'))$$, 'leer una conversación ajena');
select pg_temp.rechaza($$select public.enviar_mensaje(pg_temp.dato('charla'), 'Hola')$$, 'escribir en una conversación ajena');
select pg_temp.verifica((select count(*) = 0 from public.mis_conversaciones()), 'las conversaciones ajenas no aparecen');
select pg_temp.rechaza($$select public.reportar('conversacion', 'acoso', '', null, null, pg_temp.dato('charla'))$$, 'reportar una conversación ajena');
select pg_temp.rechaza($$select public.iniciar_conversacion('Hola', pg_temp.dato('viaje'))$$, 'escribir sobre un viaje sin participar');
select pg_temp.soy('a');
select pg_temp.rechaza($$select public.mensajes_de(pg_temp.dato('charla'))$$, 'leer mensajes privados por administrar');
select pg_temp.soy('e');
insert into public.bloqueos (bloqueado_id) values ('00000000-0000-4000-8000-00000000000c');
select pg_temp.soy('c');
select pg_temp.rechaza($$select public.enviar_mensaje(pg_temp.dato('charla'), 'Hola')$$, 'escribirle a quien te bloqueó');
select pg_temp.verifica((select count(*) = 0 from public.bloqueos), 'nadie se entera de quién lo bloqueó');
select pg_temp.sin_efecto($$delete from public.bloqueos$$, 'levantar el bloqueo de otra persona');

-- Reportes y revisión de mensajes
select pg_temp.soy('e');
select public.reportar('conversacion', 'acoso', 'Prueba', null, null, pg_temp.dato('charla'));
select pg_temp.rechaza($$select public.reportar('conversacion', 'acoso', 'Prueba', null, null, pg_temp.dato('charla'))$$, 'repetir un reporte abierto');
select pg_temp.rechaza($$select * from public.admin_reportes()$$, 'ver reportes con una cuenta común');
select pg_temp.soy('a');
select pg_temp.guardar('reporte', (select f ->> 'id' from public.admin_reportes() f where f ->> 'sobre' = 'conversacion' order by (f ->> 'id')::bigint desc limit 1));
select pg_temp.rechaza($$select * from public.revisar_conversacion(current_setting('prueba.reporte')::bigint, '')$$, 'revisar mensajes sin justificar');
select pg_temp.verifica((select count(*) = 2 from public.revisar_conversacion(current_setting('prueba.reporte')::bigint, 'Revisión de prueba')), 'con un reporte abierto y justificación se revisa');
select pg_temp.verifica((select count(*) = 1 from public.admin_registro() r where r ->> 'accion' = 'revisar_conversacion' and r ->> 'objetivo' = 'Reporte ' || current_setting('prueba.reporte')), 'la revisión queda registrada');
select pg_temp.rechaza($$select public.atender_reporte(current_setting('prueba.reporte')::bigint, 'resuelto')$$, 'cerrar un reporte sin explicar');
select public.atender_reporte(current_setting('prueba.reporte')::bigint, 'resuelto', 'Reporte de prueba');
select pg_temp.rechaza($$select * from public.revisar_conversacion(current_setting('prueba.reporte')::bigint, 'Otra vez')$$, 'revisar mensajes con el reporte cerrado');
select pg_temp.rechaza($$delete from public.registro_moderacion$$, 'borrar el registro de moderación');

-- Actividades: cupo, lista de espera y punto de encuentro
select pg_temp.soy('c');
select pg_temp.guardar('actividad', public.publicar('actividades', pg_temp.actividad(1)));
select public.definir_punto_encuentro(pg_temp.dato('actividad'), 'Portón verde');
select pg_temp.soy('d');
select pg_temp.guardar('anotado_d', public.responder(pg_temp.dato('actividad')));
select pg_temp.verifica((select f ->> 'punto_encuentro' is null from public.publicaciones_de('actividades', pg_temp.dato('actividad')) f), 'el punto de encuentro no se ve sin confirmar');
select pg_temp.soy('c');
select public.resolver_solicitud(pg_temp.dato('anotado_d'), 'aceptada');
select pg_temp.soy('f');
select pg_temp.guardar('anotado_f', public.responder(pg_temp.dato('actividad')));
select pg_temp.verifica((select f -> 'solicitudes' -> 0 ->> 'estado' = 'espera' from public.publicaciones_de('actividades', pg_temp.dato('actividad')) f), 'con el cupo lleno se pasa a la lista de espera');
select pg_temp.soy('d');
select pg_temp.verifica((select f ->> 'punto_encuentro' = 'Portón verde' from public.publicaciones_de('actividades', pg_temp.dato('actividad')) f), 'el punto de encuentro lo ve quien está confirmado');
select pg_temp.soy('c');
select pg_temp.rechaza($$select public.resolver_solicitud(pg_temp.dato('anotado_f'), 'aceptada')$$, 'superar el cupo desde la lista de espera');
select pg_temp.rechaza($$select public.publicar('actividades', pg_temp.actividad(1) || '{"modalidad": "organizada", "emprendimiento_id": "drugstore-el-mollar"}')$$, 'vincular un emprendimiento ajeno');
select public.publicar('actividades', pg_temp.actividad(3) || '{"modalidad": "interes", "cupo": null, "fecha": null, "desde": null, "hasta": null, "frecuencia": "a-definir"}');

-- Clasificados y ayuda
select pg_temp.guardar('aviso', public.publicar('clasificados', jsonb_build_object('tipo', 'vendo', 'categoria', (select min(id) from public.categorias where modulo = 'clasificados'),
  'titulo', 'Mesa de prueba', 'descripcion', 'Mesa de madera', 'condicion', 'buen-estado', 'precio', 1000, 'moneda', 'ARS', 'zona', 'El Mollar')));
select pg_temp.rechaza($$select public.publicar('clasificados', jsonb_build_object('tipo', 'vendo', 'categoria', (select min(id) from public.categorias where modulo = 'clasificados'),
  'titulo', 'mesa de PRUEBA', 'descripcion', 'Otra', 'condicion', 'nuevo', 'precio', 1000, 'moneda', 'ARS', 'zona', 'El Mollar'))$$, 'repetir un clasificado activo');
select pg_temp.rechaza($$select public.cambiar_precio(pg_temp.dato('aviso'), 10, null)$$, 'poner un precio sin moneda');
select pg_temp.rechaza($$select public.publicar('clasificados', '{"tipo": "vendo", "titulo": "Con foto ajena", "descripcion": "x", "precio": 1, "moneda": "ARS", "zona": "Z", "categoria": "otros",
  "imagenes": ["00000000-0000-4000-8000-00000000000d/00000000-0000-4000-8000-000000000001.jpg"]}')$$, 'usar una imagen de otra persona');
select pg_temp.guardar('ayuda', public.publicar('ayuda', jsonb_build_object('tipo', 'necesita', 'categoria', (select min(id) from public.categorias where modulo = 'ayuda'),
  'titulo', 'Ayuda de prueba', 'descripcion', 'Necesito una mano', 'zona', 'El Mollar')));
select pg_temp.soy('d');
insert into public.favoritos (publicacion_id) values (pg_temp.dato('aviso'));
select pg_temp.rechaza($$insert into public.favoritos (usuario_id, publicacion_id) values ('00000000-0000-4000-8000-00000000000e', pg_temp.dato('aviso'))$$, 'guardar favoritos por otra persona');
select pg_temp.guardar('ayuda_d', public.responder(pg_temp.dato('ayuda')));
select pg_temp.soy('f');
select pg_temp.guardar('ayuda_f', public.responder(pg_temp.dato('ayuda')));
select pg_temp.verifica((select count(*) = 0 from public.favoritos), 'los favoritos ajenos no se ven');
select public.iniciar_conversacion('¿Sigue disponible?', pg_temp.dato('aviso'));
select pg_temp.soy('c');
select public.resolver_solicitud(pg_temp.dato('ayuda_d'), 'aceptada');
select pg_temp.rechaza($$select public.resolver_solicitud(pg_temp.dato('ayuda_f'), 'aceptada')$$, 'aceptar a dos personas para la misma ayuda');
select public.cambiar_estado(pg_temp.dato('ayuda'), 'resuelto');

-- Imágenes
select pg_temp.rechaza($$insert into storage.objects (bucket_id, name) values ('publicaciones', '00000000-0000-4000-8000-00000000000d/00000000-0000-4000-8000-000000000001.jpg')$$, 'subir imágenes a la carpeta de otra persona');
select pg_temp.rechaza($$insert into storage.objects (bucket_id, name) values ('publicaciones', '00000000-0000-4000-8000-00000000000c/pagina.html')$$, 'subir otro tipo de archivo');

-- Emprendimientos
select pg_temp.guardar('negocio_id', gen_random_uuid());
select set_config('prueba.negocio', public.enviar_emprendimiento('{"nombre": "Taller de Prueba", "categoria": "comercios", "resumen": "Un taller para las pruebas", "responsable": "Caro Prueba", "contacto": "contacto privado", "autorizacion": true}'), true);
select pg_temp.verifica((select count(*) = 3 from public.emprendimientos_publicos()), 'un emprendimiento sin aprobar no se publica');
select pg_temp.rechaza($$select public.revisar_emprendimiento(current_setting('prueba.negocio'), 'aprobar')$$, 'aprobar el propio emprendimiento');
select pg_temp.soy('d');
select pg_temp.rechaza($$select public.enviar_emprendimiento('{"nombre": "Robado", "categoria": "comercios", "resumen": "Un resumen cualquiera", "responsable": "Dani P", "contacto": "contacto", "autorizacion": true}', current_setting('prueba.negocio'))$$, 'cambiar un emprendimiento ajeno');
select pg_temp.soy('a');
select public.revisar_emprendimiento(current_setting('prueba.negocio'), 'aprobar');
select pg_temp.soy('c');
select public.enviar_emprendimiento('{"nombre": "Taller Cambiado", "categoria": "comercios", "resumen": "Un taller para las pruebas", "responsable": "Caro Prueba", "contacto": "contacto privado", "autorizacion": true}', current_setting('prueba.negocio'));
select pg_temp.verifica((select count(*) = 1 from public.emprendimientos_publicos() e where e ->> 'nombre' = 'Taller de Prueba' and not e::text like '%contacto privado%'), 'los cambios esperan aprobación y los datos internos no se publican');
select pg_temp.soy('a');
select public.revisar_emprendimiento(current_setting('prueba.negocio'), 'aprobar');
select pg_temp.verifica((select count(*) = 1 from public.emprendimientos_publicos() e where e ->> 'nombre' = 'Taller Cambiado'), 'al aprobarlos se ven');

-- Moderación
select public.moderar_publicacion(pg_temp.dato('aviso'), 'ocultar', 'Prueba de moderación');
select pg_temp.soy('f');
select pg_temp.verifica((select count(*) = 0 from public.publicaciones_de('clasificados', pg_temp.dato('aviso'))), 'una publicación oculta deja de verse');
select pg_temp.rechaza(orden, 'usar sin permiso ' || orden) from unnest(array[
  $$select public.admin_resumen()$$, $$select * from public.admin_usuarios()$$, $$select * from public.admin_publicaciones()$$, $$select * from public.admin_emprendimientos()$$,
  $$select * from public.admin_registro()$$, $$select * from public.admin_configuracion()$$, $$select public.guardar_configuracion('mensajes_por_hora', 9)$$,
  $$select public.suspender_cuenta('00000000-0000-4000-8000-00000000000c', 'Porque sí')$$, $$select public.verificar_residencia(auth.uid(), true, 'Porque sí')$$,
  $$select public.moderar_publicacion(pg_temp.dato('aviso'), 'restaurar', 'Porque sí')$$, $$select public.publicar_comunicado('novedades', 'Hola', 'Hola a todos', current_date, current_date + 1)$$,
  $$select public.asignar_responsable('drugstore-el-mollar', auth.uid())$$, $$select public.editar_ficha('drugstore-el-mollar', '{}', 'Porque sí')$$,
  $$select public.guardar_categoria('nueva', 'Nueva', 'leaf', 'oliva')$$, $$select * from public.admin_imagenes_sin_uso()$$, $$select * from public.revisar_conversacion(1, 'Porque sí')$$]) orden;
select pg_temp.soy('c');
select pg_temp.rechaza($$select public.eliminar_publicacion(pg_temp.dato('aviso'))$$, 'eliminar una publicación en revisión');
select pg_temp.soy('a');
select pg_temp.rechaza($$select public.suspender_cuenta(auth.uid(), 'Me suspendo')$$, 'suspender la propia cuenta');
select public.asignar_rol('00000000-0000-4000-8000-00000000000f', 'moderador', '{suspender_cuentas}');
select public.publicar_comunicado('novedades', 'Comunicado de prueba', 'Se deshace al terminar', (now() at time zone 'America/Argentina/Salta')::date, current_date + 5);
select public.publicar_comunicado('servicios', 'Comunicado programado', 'Se deshace al terminar', current_date + 3, current_date + 5);
select pg_temp.verifica((select count(*) = 1 from public.comunicados), 'un comunicado programado no se ve hasta su fecha');
select pg_temp.rechaza($$select public.publicar_comunicado('servicios', 'Fechas al revés', 'No corresponde', current_date + 3, current_date)$$, 'publicar un comunicado que vence antes de publicarse');
select pg_temp.soy('f');
select pg_temp.rechaza($$select public.suspender_cuenta('00000000-0000-4000-8000-00000000000a', 'Porque sí')$$, 'suspender a la administración siendo moderador');
select pg_temp.rechaza($$select * from public.admin_reportes()$$, 'ver reportes sin ese permiso de moderación');
select public.suspender_cuenta('00000000-0000-4000-8000-00000000000c', 'Prueba de suspensión', 5);
select pg_temp.soy('c');
select pg_temp.rechaza($$select public.publicar('viajes', pg_temp.viaje(1))$$, 'publicar con la cuenta suspendida');
select pg_temp.rechaza($$select public.enviar_mensaje(pg_temp.dato('charla'), 'Hola')$$, 'escribir con la cuenta suspendida');
select pg_temp.sin_efecto($$update public.perfiles set presentacion = 'Otra' where id = auth.uid()$$, 'cambiar el perfil con la cuenta suspendida');
select pg_temp.verifica((select count(*) = 1 from public.suspensiones), 'la persona ve el motivo de su suspensión');
select pg_temp.soy('d');
select pg_temp.verifica((select count(*) = 0 from public.publicaciones_de('ayuda', pg_temp.dato('ayuda')) f where f ->> 'autor_id' = '00000000-0000-4000-8000-00000000000c' and f -> 'solicitudes' = '[]'), 'las publicaciones de una cuenta suspendida no se ofrecen');
select pg_temp.soy('f');
select public.reactivar_cuenta('00000000-0000-4000-8000-00000000000c', 'Fin de la prueba');

-- Correcciones de la auditoría. Ana y Dani administran, Fede modera con todos los
-- permisos, Caro publica y Eva participa.
reset role;
update public.roles_usuario set rol = 'administrador' where usuario_id = '00000000-0000-4000-8000-00000000000d';
update public.roles_usuario set rol = 'moderador', permisos = enum_range(null::public.permiso_moderacion) where usuario_id = '00000000-0000-4000-8000-00000000000f';
delete from public.bloqueos where usuario_id = '00000000-0000-4000-8000-00000000000e';
create function pg_temp.ayuda(titulo text) returns jsonb language sql as $$
  select jsonb_build_object('tipo', 'ofrece', 'categoria', 'otras', 'titulo', titulo, 'descripcion', 'Prueba', 'zona', 'El Mollar');
$$;

-- Responsables y conversaciones
select pg_temp.soy('a');
set local role authenticated;
select public.asignar_responsable('envios-el-mollar', '00000000-0000-4000-8000-00000000000c');
select pg_temp.soy('e');
select pg_temp.guardar('consulta', public.iniciar_conversacion('Consulta de prueba', null, 'envios-el-mollar'));
select pg_temp.soy('c');
select pg_temp.verifica((select count(*) = 1 from public.mensajes_de(pg_temp.dato('consulta'))), 'el responsable recibe las consultas');
select pg_temp.soy('a');
select public.asignar_responsable('envios-el-mollar', '00000000-0000-4000-8000-00000000000c', false);
select pg_temp.soy('e');
select pg_temp.rechaza($$select public.enviar_mensaje(pg_temp.dato('consulta'), 'Hola')$$, 'escribirle a un emprendimiento que se quedó sin responsable');
select pg_temp.soy('a');
select public.asignar_responsable('envios-el-mollar', '00000000-0000-4000-8000-00000000000f');
select pg_temp.soy('e');
select public.enviar_mensaje(pg_temp.dato('consulta'), 'Para el responsable nuevo');
select pg_temp.soy('c');
select pg_temp.rechaza($$select * from public.mensajes_de(pg_temp.dato('consulta'))$$, 'leer las consultas después de dejar de ser responsable');
select pg_temp.rechaza($$select public.enviar_mensaje(pg_temp.dato('consulta'), 'Hola')$$, 'responder por un emprendimiento que ya no es propio');
select pg_temp.verifica((select count(*) = 0 from public.notificaciones where enlace like '%' || current_setting('prueba.consulta')), 'los avisos de esas consultas también se van');
select pg_temp.soy('f');
select pg_temp.verifica((select count(*) = 2 from public.mensajes_de(pg_temp.dato('consulta'))), 'el responsable nuevo recibe las consultas anteriores');
select pg_temp.soy('e');
select pg_temp.verifica((select count(*) = 2 from public.mensajes_de(pg_temp.dato('consulta'))), 'quien consultó conserva su conversación');

-- Moderar sin conflictos de interés
select pg_temp.soy('f');
select pg_temp.guardar('de_f', public.publicar('ayuda', pg_temp.ayuda('De quien modera')));
select pg_temp.soy('a');
select pg_temp.guardar('de_a', public.publicar('ayuda', pg_temp.ayuda('De la administración')));
select public.moderar_publicacion(pg_temp.dato('de_f'), 'ocultar', 'Prueba de moderación');
select pg_temp.soy('f');
select pg_temp.rechaza($$select public.moderar_publicacion(pg_temp.dato('de_f'), 'restaurar', 'Me la restauro')$$, 'restaurar lo propio siendo moderador');
select pg_temp.rechaza($$select public.moderar_publicacion(pg_temp.dato('de_a'), 'ocultar', 'Porque sí')$$, 'ocultar algo de la administración siendo moderador');
select pg_temp.rechaza($$select public.revisar_emprendimiento('envios-el-mollar', 'suspender', 'Porque sí')$$, 'decidir sobre el propio emprendimiento siendo moderador');
select pg_temp.rechaza($$select public.editar_ficha('envios-el-mollar', '{"nombre": "Otro", "categoria": "logistica", "resumen": "Resumen de prueba"}', 'Porque sí')$$, 'corregir la propia ficha sin aprobación');
select public.moderar_publicacion(pg_temp.dato('aviso'), 'restaurar', 'Prueba de moderación');
select pg_temp.soy('e');
select public.reportar('emprendimiento', 'enganosa', 'Prueba', null, 'envios-el-mollar');
select pg_temp.soy('a');
select pg_temp.guardar('reporte', (select max((r ->> 'id')::bigint) from public.admin_reportes() r where r ->> 'emprendimiento_id' = 'envios-el-mollar'));
select pg_temp.rechaza($$select public.moderar_publicacion(pg_temp.dato('de_a'), 'ocultar', 'Porque sí')$$, 'moderar lo propio habiendo otra persona en la administración');
select pg_temp.soy('f');
select pg_temp.verifica((select count(*) = 0 from public.admin_reportes() r where r ->> 'id' = current_setting('prueba.reporte')), 'quien modera no ve quién reportó su emprendimiento');
select pg_temp.rechaza($$select public.atender_reporte(current_setting('prueba.reporte')::bigint, 'desestimado', 'Porque sí')$$, 'atender un reporte sobre el propio emprendimiento');
reset role;
update public.roles_usuario set rol = 'usuario' where rol = 'administrador' and usuario_id <> '00000000-0000-4000-8000-00000000000a';
select pg_temp.soy('a');
set local role authenticated;
select public.asignar_responsable('envios-el-mollar', '00000000-0000-4000-8000-00000000000a');
select public.atender_reporte(current_setting('prueba.reporte')::bigint, 'desestimado', 'Única administración');
select pg_temp.verifica((select count(*) = 1 from public.admin_registro() r where r ->> 'accion' = 'reporte_desestimado' and r ->> 'motivo' = 'Única administración'), 'la única persona de la administración puede resolver, y queda registrado');

-- Puntos de encuentro en los grupos
select pg_temp.soy('c');
select pg_temp.guardar('grupo', public.publicar('actividades', '{"modalidad": "interes", "categoria": "deportes", "titulo": "Grupo de prueba", "descripcion": "Prueba", "organizador": "Vecinos", "zona": "El Mollar", "publico": "adultos", "frecuencia": "semanal"}'));
select pg_temp.rechaza($$select public.definir_punto_encuentro(pg_temp.dato('grupo'), 'Casa de Caro')$$, 'mostrar un punto exacto a quien se suma a un grupo sin aprobación');

-- Aceptar solicitudes
select pg_temp.guardar('viaje_2', public.publicar('viajes', pg_temp.viaje(3)));
select pg_temp.soy('d');
select pg_temp.guardar('pedido_2', public.responder(pg_temp.dato('viaje_2')));
select pg_temp.soy('e');
select pg_temp.guardar('pedido_3', public.responder(pg_temp.dato('viaje_2')));
reset role;
insert into public.suspensiones (usuario_id, motivo) values ('00000000-0000-4000-8000-00000000000d', 'Prueba');
select pg_temp.soy('c');
set local role authenticated;
select pg_temp.rechaza($$select public.resolver_solicitud(pg_temp.dato('pedido_2'), 'aceptada')$$, 'aceptar a una cuenta suspendida');
reset role;
delete from public.suspensiones where usuario_id = '00000000-0000-4000-8000-00000000000d';
update public.viajes set fecha = current_date - 3 where id = pg_temp.dato('viaje_2');
set local role authenticated;
select pg_temp.rechaza($$select public.resolver_solicitud(pg_temp.dato('pedido_3'), 'aceptada')$$, 'aceptar una solicitud de un viaje vencido');
select public.resolver_solicitud(pg_temp.dato('pedido_3'), 'rechazada');

-- Renovar clasificados
reset role;
update public.publicaciones set publicada_en = now() - interval '10 days' where id = pg_temp.dato('aviso');
set local role authenticated;
select public.cambiar_estado(pg_temp.dato('aviso'), 'vendido');
select public.cambiar_estado(pg_temp.dato('aviso'), 'activo');
reset role;
select pg_temp.verifica((select publicada_en < now() - interval '9 days' from public.publicaciones where id = pg_temp.dato('aviso')), 'reactivar un clasificado vigente no lo pone primero');
update public.publicaciones set publicada_en = now() - interval '40 days' where id = pg_temp.dato('aviso');
set local role authenticated;
select public.cambiar_estado(pg_temp.dato('aviso'), 'activo');
reset role;
select pg_temp.verifica((select publicada_en = now() from public.publicaciones where id = pg_temp.dato('aviso')), 'uno vencido sí se renueva');

-- Cambios repetidos
select pg_temp.soy('e');
set local role authenticated;
select public.responder(pg_temp.dato('grupo'));
select pg_temp.soy('c');
select public.cambiar_estado(pg_temp.dato('grupo'), case when i % 2 = 0 then 'formado' else 'activo' end) from generate_series(1, 10) i;
select pg_temp.soy('e');
select pg_temp.verifica((select count(*) = 1 from public.notificaciones where enlace like '%' || current_setting('prueba.grupo')), 'los avisos iguales sin leer no se repiten');
select pg_temp.soy('c');
select pg_temp.rechaza($$select public.cambiar_estado(pg_temp.dato('grupo'), case when i % 2 = 0 then 'formado' else 'activo' end) from generate_series(1, 60) i$$, 'hacer cambios sin límite');
select pg_temp.rechaza($$select public.publicar('viajes', pg_temp.viaje(3), pg_temp.dato('viaje_2')) from generate_series(1, 60)$$, 'editar sin límite');

-- Términos vigentes
reset role;
delete from public.aceptaciones where usuario_id = '00000000-0000-4000-8000-00000000000e' and documento = 'terminos';
select pg_temp.soy('e');
set local role authenticated;
select pg_temp.rechaza($$select public.publicar('ayuda', pg_temp.ayuda('Sin aceptar'))$$, 'publicar sin aceptar los términos vigentes');
select pg_temp.rechaza($$select public.enviar_mensaje(pg_temp.dato('consulta'), 'Hola')$$, 'escribir sin aceptar los términos vigentes');
select pg_temp.rechaza($$select public.responder(pg_temp.dato('de_a'))$$, 'responder sin aceptar los términos vigentes');
select public.aceptar_documentos('2026-12-24', '2026-12-24');
select public.enviar_mensaje(pg_temp.dato('consulta'), 'Ya los acepté');

-- Fotos de perfil
insert into storage.objects (bucket_id, name) select 'avatares', auth.uid() || '/' || gen_random_uuid() || '.jpg' from generate_series(1, 1);
reset role;
insert into storage.objects (bucket_id, name) select 'avatares', auth.uid() || '/' || gen_random_uuid() || '.jpg' from generate_series(1, 4);
set local role authenticated;
select pg_temp.rechaza($$insert into storage.objects (bucket_id, name) values ('avatares', auth.uid() || '/' || gen_random_uuid() || '.jpg')$$, 'guardar fotos de perfil sin límite');

-- Comunicados
set local role anon;
select pg_temp.verifica((select count(titulo) >= 1 from public.comunicados), 'sin cuenta se leen los comunicados');
select pg_temp.rechaza('select autor_id from public.comunicados', 'ver qué cuenta publicó un comunicado');
reset role;
set local role authenticated;

-- Eliminar una cuenta con publicaciones, mensajes y un emprendimiento
select pg_temp.soy('c');
select public.eliminar_mi_cuenta();
select pg_temp.soy('d');
select pg_temp.verifica((select count(*) = 0 from public.publicaciones_de('actividades', pg_temp.dato('actividad'))), 'al eliminar la cuenta se van sus publicaciones');
select pg_temp.verifica((select count(*) >= 1 from public.notificaciones where tipo = 'cancelacion'), 'y se avisa a quienes participaban');
select pg_temp.soy('e');
select pg_temp.verifica((select count(*) = 1 from public.mis_conversaciones() c where c ->> 'con' = 'Cuenta eliminada'), 'la otra persona conserva lo que escribió');
reset role;
select pg_temp.verifica((select estado = 'suspendido' and contactos = '[]' from public.emprendimientos where id = current_setting('prueba.negocio')), 'un emprendimiento sin responsable sale del directorio');

-- Alta acompañada: Ana administra y Dani es un vecino más.
create function pg_temp.sumarse(correo text, codigo text) returns void language sql as $$
  insert into auth.users (id, aud, role, email, email_confirmed_at, raw_user_meta_data) values (gen_random_uuid(), 'authenticated', 'authenticated', correo, now(),
    jsonb_build_object('registro', jsonb_build_object('nombre', 'Gala', 'apellido', 'Prueba', 'zona', 'El Mollar', 'mayor_de_edad', true, 'terminos', '2026-12-24', 'privacidad', '2026-12-24', 'invitacion', codigo)));
$$;
create function pg_temp.ficha(nombre text) returns jsonb language sql as $$
  select jsonb_build_object('nombre', nombre, 'categoria', 'comercios', 'resumen', 'Una ficha para las pruebas', 'responsable', 'Gala Prueba', 'contacto', 'contacto privado', 'autorizacion', true);
$$;
select pg_temp.soy('d');
set local role authenticated;
select pg_temp.rechaza(orden, 'usar sin ser administración ' || orden) from unnest(array[
  $$select public.crear_invitacion('Alguien')$$, $$select * from public.admin_invitaciones()$$, $$select public.anular_invitacion(gen_random_uuid())$$,
  $$select public.preparar_emprendimiento(pg_temp.ficha('Ficha ajena'))$$, $$select public.descartar_ficha('envios-el-mollar')$$]) orden;
select pg_temp.rechaza('select * from public.invitaciones', 'leer las invitaciones');
select pg_temp.rechaza($$select public.invitacion_vigente('x')$$, 'consultar invitaciones desde la página');
select pg_temp.soy('a');
select set_config('prueba.ficha', public.preparar_emprendimiento(pg_temp.ficha('Panadería de Prueba')), true);
select pg_temp.rechaza($$select public.revisar_emprendimiento(current_setting('prueba.ficha'), 'aprobar')$$, 'publicar una ficha que su responsable no autorizó');
select pg_temp.rechaza($$select public.descartar_ficha('drugstore-el-mollar')$$, 'descartar un emprendimiento que no es una ficha preparada');
select set_config('prueba.codigo_1', public.crear_invitacion('Gala', current_setting('prueba.ficha')), true);
select set_config('prueba.codigo', public.crear_invitacion('Gala', current_setting('prueba.ficha')), true);
select pg_temp.verifica((select count(*) = 1 from public.admin_invitaciones()), 'una invitación nueva reemplaza a la anterior del mismo emprendimiento');
select pg_temp.verifica((select not i::text like '%' || current_setting('prueba.codigo') || '%' from public.admin_invitaciones() i), 'el código no se vuelve a mostrar');
reset role;
select pg_temp.rechaza($$select pg_temp.sumarse('g1@ejemplo.invalid', current_setting('prueba.codigo_1'))$$, 'usar una invitación reemplazada');
select pg_temp.rechaza($$select pg_temp.sumarse('g1@ejemplo.invalid', '')$$, 'usar una invitación vacía');
update public.invitaciones set vence_en = now() - interval '1 minute';
select pg_temp.rechaza($$select pg_temp.sumarse('g1@ejemplo.invalid', current_setting('prueba.codigo'))$$, 'usar una invitación vencida');
update public.invitaciones set vence_en = now() + interval '1 day';
update public.roles_usuario set rol = 'usuario' where usuario_id = '00000000-0000-4000-8000-00000000000a';
select pg_temp.verifica(public.invitacion_vigente(current_setting('prueba.codigo')) is null, 'la invitación de quien dejó la administración no vale');
update public.roles_usuario set rol = 'administrador' where usuario_id = '00000000-0000-4000-8000-00000000000a';
insert into public.emprendimiento_responsables values (current_setting('prueba.ficha'), '00000000-0000-4000-8000-00000000000d');
select pg_temp.rechaza($$select pg_temp.sumarse('g1@ejemplo.invalid', current_setting('prueba.codigo'))$$, 'quedarse con un emprendimiento que ya tiene responsable');
delete from public.emprendimiento_responsables where emprendimiento_id = current_setting('prueba.ficha');
select pg_temp.verifica((select count(*) = 0 from auth.users where email = 'g1@ejemplo.invalid'), 'una invitación que no vale no deja una cuenta creada');
select pg_temp.sumarse('gala@ejemplo.invalid', current_setting('prueba.codigo'));
select pg_temp.rechaza($$select pg_temp.sumarse('g2@ejemplo.invalid', current_setting('prueba.codigo'))$$, 'usar dos veces una invitación');
select set_config('prueba.gala', (select id::text from auth.users where email = 'gala@ejemplo.invalid'), true);
select pg_temp.verifica((select usada_en is not null and para is null from public.invitaciones where cuenta_id = pg_temp.dato('gala')), 'al usarla se borra el nombre anotado');
select pg_temp.verifica((select rol = 'usuario' from public.roles_usuario where usuario_id = pg_temp.dato('gala')), 'una invitación no da permisos de administración');
select pg_temp.entrar(pg_temp.dato('gala'));
set local role authenticated;
select pg_temp.verifica((select count(*) = 1 from public.mis_emprendimientos() e where e ->> 'id' = current_setting('prueba.ficha')), 'el emprendimiento queda a nombre de quien fue invitado');
select pg_temp.verifica(not public.mi_correo_comprobado(), 'el correo de una invitación figura sin comprobar');
select pg_temp.soy('a');
select pg_temp.verifica((select count(*) = 1 from public.admin_usuarios('Gala') u where u -> 'correo_confirmado' = 'false'), 'la administración también lo ve sin comprobar');
select pg_temp.rechaza($$select public.revisar_emprendimiento(current_setting('prueba.ficha'), 'aprobar')$$, 'publicarla antes de que la autorice');
select pg_temp.rechaza($$select public.descartar_ficha(current_setting('prueba.ficha'))$$, 'descartar una ficha que ya tiene responsable');
select pg_temp.rechaza($$select public.crear_invitacion('Otra', current_setting('prueba.ficha'))$$, 'invitar a otra persona a un emprendimiento con responsable');
select pg_temp.entrar(pg_temp.dato('gala'));
select public.enviar_emprendimiento(pg_temp.ficha('Panadería de Gala'), current_setting('prueba.ficha'));
select pg_temp.soy('a');
select public.revisar_emprendimiento(current_setting('prueba.ficha'), 'aprobar');
select pg_temp.verifica((select count(*) = 1 from public.emprendimientos_publicos() e where e ->> 'nombre' = 'Panadería de Gala' and not e::text like '%contacto privado%'), 'una vez autorizada y aprobada se publica');
select public.descartar_ficha(public.preparar_emprendimiento(pg_temp.ficha('Ficha descartada')));
select pg_temp.verifica((select count(*) = 0 from public.admin_emprendimientos() e where e ->> 'nombre' = 'Ficha descartada'), 'una ficha descartada no deja datos');
select set_config('prueba.codigo', public.crear_invitacion('Sin negocio'), true);
select public.anular_invitacion((select (i ->> 'id')::uuid from public.admin_invitaciones() i where i ->> 'para' = 'Sin negocio'));
reset role;
select pg_temp.rechaza($$select pg_temp.sumarse('g3@ejemplo.invalid', current_setting('prueba.codigo'))$$, 'usar una invitación anulada');

-- Direcciones web en lo que ven otras personas
select pg_temp.verifica(privado.tiene_direccion_web(t), 'se reconoce como dirección web: ' || t) from unnest(array[
  'Mirá https://ejemplo.invalid/oferta', 'http:ejemplo', 'www.ejemplo.invalid', 'WWW .ejemplo', 'Entrá a mercado-ejemplo.com.ar', 'EJEMPLO.COM',
  'ofertas.xyz', 'ganá en premios.online', 'bit.ly/abc', 'wa.me/549387', 'ejemplo punto com']) t;
select pg_temp.verifica(not privado.tiene_direccion_web(t), 'no se confunde con una dirección web: ' || t) from unnest(array[
  'Mesa de roble.Es linda', 'mesa de roble.es linda', 'Vendo bici.Me mudo', 'Salgo 8.30 de la plaza', 'Rodado 26.5, aprox. 3 m', 'Llevar agua, mate, etc.',
  'Traer comida.Compartimos', 'Está en la cancha.Club El Mollar', 'Hay lugar.Online no funciona', 'S.A. de C.V.', 'a comer.', 'Tiene 2 años.Comé tranquilo']) t;
select pg_temp.entrar(pg_temp.dato('gala'));
set local role authenticated;
select pg_temp.rechaza($$select public.publicar('viajes', pg_temp.viaje(2) || '{"observaciones": "Reservá en www.ejemplo.invalid"}')$$, 'publicar una dirección web');
select pg_temp.rechaza($$update public.perfiles set presentacion = 'Mirá ejemplo.com' where id = auth.uid()$$, 'poner una dirección web en la presentación');
update public.perfiles set presentacion = 'Vivo cerca de la plaza.' where id = auth.uid();
select pg_temp.verifica((select presentacion = 'Vivo cerca de la plaza.' from public.perfiles where id = auth.uid()), 'una presentación común se guarda');
select pg_temp.verifica(public.publicar('viajes', pg_temp.viaje(2)) is not null, 'un viaje sin direcciones web se publica');
select pg_temp.soy('a');
select set_config('prueba.con_web', public.preparar_emprendimiento(pg_temp.ficha('Con página') || '{"web": "https://ejemplo.invalid/tienda", "resumen": "Mirá todo en ejemplo.com, con envíos"}'), true);
reset role;
select pg_temp.verifica((select web = 'https://ejemplo.invalid/tienda' from public.emprendimientos where id = current_setting('prueba.con_web')), 'un emprendimiento puede enlazar su página');

-- Explorar, Mi actividad y quitar a un participante
select pg_temp.entrar(pg_temp.dato('gala'));
set local role authenticated;
select pg_temp.guardar('explorado', public.publicar('ayuda', pg_temp.ayuda('Préstamo de escaleras')));
select pg_temp.guardar('grupo_gala', public.publicar('actividades', '{"modalidad": "interes", "categoria": "deportes", "titulo": "Grupo de Gala", "descripcion": "Prueba", "organizador": "Vecinos", "zona": "El Mollar", "publico": "adultos", "frecuencia": "semanal"}'));
reset role;
select set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.sub', '', true);
set local role anon;
select pg_temp.verifica((select count(*) = 1 and bool_and(e ->> 'modulo' = 'ayuda') from public.explorar('prestamos ESCALERA') e), 'se busca sin acentos ni plural');
select pg_temp.verifica((select count(*) = 0 from public.explorar('escalera inexistente') e), 'tienen que estar todas las palabras');
select pg_temp.verifica((select count(*) = 0 from public.explorar('escalera', 'viajes') e), 'se busca en un solo módulo');
select pg_temp.verifica((select count(*) = 0 from public.explorar('%') e), 'los comodines no traen todo');
select pg_temp.verifica((select bool_and(not e ?| array['autor_id', 'nombre', 'solicitudes', 'punto_detalle']) from public.explorar() e), 'explorar no trae datos de las personas');
select pg_temp.rechaza('select public.mis_movimientos()', 'ver movimientos sin cuenta');
select pg_temp.rechaza('select public.quitar_participante(gen_random_uuid())', 'quitar participantes sin cuenta');
reset role;
select pg_temp.soy('a');
set local role authenticated;
select public.responder(pg_temp.dato('grupo_gala'), 1, true);
select public.responder(pg_temp.dato('explorado'));
select pg_temp.guardar('pedido_a', (select (m ->> 'solicitud')::uuid from public.mis_movimientos() m where m ->> 'publicacion' = current_setting('prueba.explorado')));
select pg_temp.verifica((select m ->> 'con' like 'Gala%' and m -> 'recibida' = 'false' from public.mis_movimientos() m where m ->> 'publicacion' = current_setting('prueba.explorado')), 'quien pide ve su solicitud');
select pg_temp.rechaza($$select public.quitar_participante(pg_temp.dato('pedido_a'))$$, 'quitar en una publicación ajena');
select pg_temp.entrar(pg_temp.dato('gala'));
select pg_temp.verifica((public.pendientes() ->> 'actividad')::integer = 1, 'cuenta la solicitud que espera respuesta');
select pg_temp.rechaza($$select public.quitar_participante(pg_temp.dato('pedido_a'))$$, 'quitar a alguien que todavía no fue aceptado');
select public.resolver_solicitud(pg_temp.dato('pedido_a'), 'aceptada');
select pg_temp.verifica((public.pendientes() ->> 'actividad')::integer = 0, 'al responder deja de contarse');
select public.quitar_participante(pg_temp.dato('pedido_a'));
select public.quitar_participante((select (m ->> 'solicitud')::uuid from public.mis_movimientos() m where m ->> 'publicacion' = current_setting('prueba.grupo_gala')));
select pg_temp.verifica((select count(*) = 2 and bool_and(m ->> 'estado' = 'rechazada') from public.mis_movimientos() m where m ->> 'publicacion' in (current_setting('prueba.explorado'), current_setting('prueba.grupo_gala'))), 'quien publicó puede quitar a quien aceptó o se sumó');
reset role;
select pg_temp.verifica((select count(*) = 2 from public.notificaciones where usuario_id = '00000000-0000-4000-8000-00000000000a' and mensaje like 'Ya no participás en%'), 'se le avisa a quien fue quitado');
update public.publicaciones set oculta_en = now(), motivo_oculta = 'Prueba' where id = pg_temp.dato('explorado');
select pg_temp.entrar(pg_temp.dato('gala'));
set local role authenticated;
select pg_temp.verifica((select count(*) = 0 from public.explorar('escalera') e), 'una publicación oculta no se encuentra');
select pg_temp.entrar('00000000-0000-4000-8000-00000000000a');
select pg_temp.verifica((select count(*) = 0 from public.mis_movimientos() m where m ->> 'publicacion' = current_setting('prueba.explorado')), 'una publicación oculta tampoco figura en los movimientos de otra persona');
reset role;
select pg_temp.guardar('vencido', (select id from public.publicaciones where modulo = 'viajes' and autor_id = pg_temp.dato('gala') limit 1));
update public.viajes set fecha = current_date - 3 where id = pg_temp.dato('vencido');
set local role authenticated;
select pg_temp.verifica((select count(*) = 0 from public.publicaciones_de('viajes') v where v ->> 'id' = current_setting('prueba.vencido')), 'el listado no trae lo vencido de otras personas');
select pg_temp.entrar(pg_temp.dato('gala'));
select pg_temp.verifica((select count(*) = 1 from public.publicaciones_de('viajes') v where v ->> 'id' = current_setting('prueba.vencido')), 'quien publicó sí ve lo suyo aunque haya vencido');
reset role;

-- Consultas a la administración
select pg_temp.entrar(pg_temp.dato('gala'));
set local role authenticated;
select pg_temp.rechaza($$select * from public.consultas$$, 'leer la tabla de consultas');
select pg_temp.rechaza($$select public.consultar_administracion('uso', 'corta')$$, 'enviar una consulta vacía');
select pg_temp.rechaza($$select public.consultar_administracion('inventado', 'Una consulta de prueba')$$, 'enviar una consulta con otro tema');
select public.consultar_administracion('uso', 'Consulta de Gala: ¿cómo cambio mi foto?');
select pg_temp.rechaza($$select public.admin_consultas()$$, 'leer consultas ajenas sin ser administración');
select pg_temp.rechaza($$select public.responder_consulta(1, 'Hola')$$, 'responder consultas sin ser administración');
reset role;
insert into public.suspensiones (usuario_id, motivo) values (pg_temp.dato('gala'), 'Prueba de consultas');
set local role authenticated;
select pg_temp.rechaza($$select public.publicar('ayuda', pg_temp.ayuda('Sin permiso'))$$, 'publicar con la cuenta suspendida');
select public.consultar_administracion('cuenta', 'Pido que revisen la suspensión.');
select pg_temp.verifica((select count(*) = 2 from public.mis_consultas()), 'una cuenta suspendida puede pedir una revisión');
do $$ begin for i in 1..3 loop perform public.consultar_administracion('uso', 'Otra consulta de prueba'); end loop; end $$;
select pg_temp.rechaza($$select public.consultar_administracion('uso', 'Una consulta de más')$$, 'pasar el límite diario de consultas');
reset role;
delete from public.suspensiones where usuario_id = pg_temp.dato('gala');
select pg_temp.soy('a');
set local role authenticated;
select pg_temp.verifica((select count(*) = 0 from public.mis_consultas()), 'cada persona ve solo sus consultas');
select set_config('prueba.consulta', (select c ->> 'id' from public.admin_consultas() c where c ->> 'texto' like 'Consulta de Gala%'), true);
select pg_temp.verifica((public.admin_resumen() #>> '{metricas,consultas_pendientes}')::integer = 5, 'el resumen cuenta las consultas sin responder');
select public.responder_consulta(current_setting('prueba.consulta')::bigint, 'Desde Mi perfil, en Configuración.');
select pg_temp.rechaza($$select public.responder_consulta(current_setting('prueba.consulta')::bigint, 'Otra vez')$$, 'responder dos veces la misma consulta');
select pg_temp.entrar(pg_temp.dato('gala'));
select pg_temp.verifica((select count(*) = 1 from public.mis_consultas() c where c ->> 'respuesta' like 'Desde Mi perfil%'), 'quien consultó ve la respuesta');
reset role;
select pg_temp.verifica((select count(*) = 1 from public.notificaciones where usuario_id = pg_temp.dato('gala') and enlace = 'contacto.html#consultas'), 'se le avisa a quien consultó');
select set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.sub', '', true);
set local role anon;
select pg_temp.rechaza($$select public.consultar_administracion('uso', 'Una consulta sin cuenta')$$, 'enviar consultas sin cuenta');
reset role;

-- Una conversación se borra recién cuando se va la última persona
insert into public.conversaciones (id, asunto) values ('00000000-0000-4000-8000-0000000000c1', 'Prueba');
insert into public.participantes (conversacion_id, usuario_id) values
  ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-00000000000a'), ('00000000-0000-4000-8000-0000000000c1', pg_temp.dato('gala'));
insert into public.mensajes (conversacion_id, autor_id, texto) values ('00000000-0000-4000-8000-0000000000c1', pg_temp.dato('gala'), 'Hola');
delete from public.participantes where conversacion_id = '00000000-0000-4000-8000-0000000000c1' and usuario_id <> pg_temp.dato('gala');
select pg_temp.verifica(exists (select 1 from public.conversaciones where id = '00000000-0000-4000-8000-0000000000c1'), 'una conversación con alguien no se borra');
delete from auth.users where id = pg_temp.dato('gala');
select pg_temp.verifica(not exists (select 1 from public.conversaciones where id = '00000000-0000-4000-8000-0000000000c1'), 'al eliminarse la última cuenta no queda la conversación vacía');

-- Ninguna función nueva queda abierta por descuido
select pg_temp.verifica((select array_agg(proname::text order by proname) = '{emprendimientos_publicos,explorar,perfiles_visibles,publicaciones_de}'
  from pg_proc where pronamespace = 'public'::regnamespace and has_function_privilege('anon', oid, 'execute')), 'sin cuenta solo se pueden usar las funciones de lectura');
select pg_temp.verifica((select bool_and(relrowsecurity) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'), 'todas las tablas públicas tienen RLS');

rollback;
