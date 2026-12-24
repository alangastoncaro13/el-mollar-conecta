-- Imágenes de publicaciones y emprendimientos.
--
-- La página las reduce y las vuelve a dibujar antes de subirlas: así se pierden
-- los metadatos (que pueden incluir la ubicación) y cualquier otra cosa que
-- trajera el archivo. Por cada imagen suben dos: la grande y la miniatura (-m).
--
-- El depósito es público: una imagen se ve con su dirección, que no se puede
-- adivinar ni listar. Las fotos de perfil siguen en el depósito privado.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('publicaciones', 'publicaciones', true, 800000, array['image/jpeg']);

create function privado.puede_subir_imagen(ruta text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select ruta ~ ('^' || auth.uid()::text || '/[0-9a-f-]{36}(-m)?\.jpg$')
    and privado.cuenta_activa(auth.uid())
    and (select count(*) from storage.objects o where o.bucket_id = 'publicaciones' and split_part(o.name, '/', 1) = auth.uid()::text)
      < 2 * privado.limite('imagenes_por_cuenta');
$$;

create policy "Cada persona sube imágenes a su carpeta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'publicaciones' and privado.puede_subir_imagen(name));
create policy "Cada persona ve la lista de sus imágenes" on storage.objects
  for select to authenticated
  using (bucket_id = 'publicaciones' and (split_part(name, '/', 1) = (select auth.uid())::text or (select public.es_administrador())));
create policy "Cada persona borra sus imágenes" on storage.objects
  for delete to authenticated
  using (bucket_id = 'publicaciones' and (split_part(name, '/', 1) = (select auth.uid())::text or (select public.es_administrador())));

-- Archivos que no usa ninguna publicación, para liberar espacio desde el panel.
create function public.admin_imagenes_sin_uso() returns setof text
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform privado.exigir_administracion();
  return query
    select o.name::text from storage.objects o
    where o.bucket_id = 'publicaciones' and o.created_at < now() - interval '1 day'
      and not exists (select 1 from public.imagenes i where i.ruta = replace(o.name, '-m.jpg', '.jpg'))
      and not exists (select 1 from public.emprendimientos e where replace(o.name, '-m.jpg', '.jpg') in (e.portada, e.propuesta ->> 'portada'))
    limit 500;
end;
$$;

-- Al eliminar la cuenta se borra todo lo de la persona. Se suma a lo anterior:
-- avisa a quienes tenían algo acordado, exige borrar también las imágenes de
-- las publicaciones y saca del directorio lo que quede sin responsable.
create or replace function public.eliminar_mi_cuenta() returns void
language plpgsql security definer set search_path = ''
as $$
declare
  cuenta uuid := auth.uid();
begin
  if cuenta is null then
    raise exception 'Hace falta ingresar.' using errcode = 'insufficient_privilege';
  end if;
  if not exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) metodo
    where metodo ->> 'method' = 'password'
      and to_timestamp((metodo ->> 'timestamp')::bigint) > now() - interval '5 minutes'
  ) then
    raise exception 'Volvé a escribir tu contraseña para eliminar la cuenta.' using errcode = 'insufficient_privilege';
  end if;
  lock table public.roles_usuario in share row exclusive mode;
  if exists (select 1 from public.roles_usuario where usuario_id = cuenta and rol = 'administrador')
    and not exists (select 1 from public.roles_usuario where rol = 'administrador' and usuario_id <> cuenta) then
    raise exception 'Sos la única persona en la administración. Asigná ese rol a otra antes de eliminar tu cuenta.'
      using errcode = 'check_violation';
  end if;
  -- Los archivos se borran desde la página, con la API de Storage. Si quedara
  -- alguno, la cuenta no se elimina.
  if exists (
    select 1 from storage.objects
    where bucket_id in ('avatares', 'publicaciones') and split_part(name, '/', 1) = cuenta::text
  ) then
    raise exception 'Primero hay que borrar tus fotos.' using errcode = 'check_violation';
  end if;

  perform privado.avisar(s.autor_id, 'cancelacion', 'Se canceló "' || p.titulo || '": quien publicó eliminó su cuenta.')
  from public.publicaciones p join public.solicitudes s on s.publicacion_id = p.id
  where p.autor_id = cuenta and s.estado in ('pendiente', 'aceptada', 'espera', 'interesada') and privado.recibe_solicitudes(p);
  perform privado.avisar(p.autor_id, 'cancelacion', privado.nombre_de(cuenta) || ' eliminó su cuenta y ya no participa en "' || p.titulo || '".', privado.enlace_publicacion(p))
  from public.solicitudes s join public.publicaciones p on p.id = s.publicacion_id
  where s.autor_id = cuenta and s.estado in ('pendiente', 'aceptada', 'espera', 'interesada') and privado.recibe_solicitudes(p);

  delete from public.emprendimientos_internos i using public.emprendimiento_responsables r
  where r.emprendimiento_id = i.emprendimiento_id and r.usuario_id = cuenta
    and not exists (select 1 from public.emprendimiento_responsables o where o.emprendimiento_id = i.emprendimiento_id and o.usuario_id <> cuenta);
  update public.emprendimientos e
  set estado = case when e.estado = 'aprobado' then 'suspendido' else 'rechazado' end::public.estado_emprendimiento,
    motivo_estado = 'Su responsable eliminó la cuenta.', contactos = '[]', portada = null, propuesta = null
  where exists (select 1 from public.emprendimiento_responsables r where r.emprendimiento_id = e.id and r.usuario_id = cuenta)
    and not exists (select 1 from public.emprendimiento_responsables r where r.emprendimiento_id = e.id and r.usuario_id <> cuenta);
  delete from auth.users where id = cuenta;
end;
$$;

-- Permisos de ejecución: todo cerrado y se abre una por una. es_administrador()
-- y las demás funciones de cuentas conservan los suyos.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as firma, p.proname from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname in (
      'publicaciones_de', 'mis_publicaciones', 'publicar', 'cambiar_precio', 'responder', 'resolver_solicitud', 'cancelar_solicitud', 'cambiar_estado',
      'archivar_publicacion', 'eliminar_publicacion', 'comunicar_novedad', 'suspender_fecha', 'definir_punto_encuentro',
      'iniciar_conversacion', 'enviar_mensaje', 'mis_conversaciones', 'mensajes_de', 'pendientes', 'reportar',
      'emprendimientos_publicos', 'mis_emprendimientos', 'enviar_emprendimiento',
      'admin_resumen', 'admin_usuarios', 'admin_antecedentes', 'suspender_cuenta', 'reactivar_cuenta', 'verificar_residencia',
      'admin_publicaciones', 'moderar_publicacion', 'admin_reportes', 'atender_reporte', 'revisar_conversacion',
      'admin_emprendimientos', 'revisar_emprendimiento', 'editar_ficha', 'asignar_responsable', 'guardar_categoria',
      'publicar_comunicado', 'retirar_comunicado', 'admin_comunicados', 'admin_configuracion', 'guardar_configuracion', 'admin_registro', 'admin_imagenes_sin_uso')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.firma);
    execute format('grant execute on function %s to authenticated', f.firma);
    -- Lo único que se puede mirar sin cuenta.
    if f.proname in ('publicaciones_de', 'emprendimientos_publicos') then
      execute format('grant execute on function %s to anon', f.firma);
    end if;
  end loop;
end;
$$;
revoke execute on all functions in schema privado from public, anon, authenticated;
grant execute on function privado.texto_publico_valido(text) to authenticated;
grant execute on function privado.foto_visible(text) to anon, authenticated;
grant execute on function privado.cuenta_activa(uuid), privado.puede_subir_imagen(text) to authenticated;
