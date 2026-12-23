-- Permisos por fila (RLS), permisos por columna y funciones públicas.
--
-- Dos barreras independientes: los GRANT dicen qué operaciones y columnas
-- existen para la página, y las políticas RLS dicen sobre qué filas.

alter table public.perfiles enable row level security;
alter table public.datos_privados enable row level security;
alter table public.preferencias_privacidad enable row level security;
alter table public.roles_usuario enable row level security;
alter table public.documentos_legales enable row level security;
alter table public.aceptaciones enable row level security;

-- Se parte de cero: nada queda abierto por la configuración del proyecto.
revoke all on public.perfiles, public.datos_privados, public.preferencias_privacidad,
  public.roles_usuario, public.documentos_legales, public.aceptaciones
  from public, anon, authenticated;

grant select on public.documentos_legales to anon, authenticated;
grant select on public.perfiles, public.datos_privados, public.preferencias_privacidad,
  public.roles_usuario, public.aceptaciones to authenticated;

-- Solo estas columnas se pueden cambiar desde la página. No hay altas ni bajas
-- directas, y nadie puede tocar roles, aceptaciones, fechas ni la verificación
-- de residencia.
grant update (nombre_visible, zona, presentacion, foto) on public.perfiles to authenticated;
grant update (nombre, apellido, telefono) on public.datos_privados to authenticated;
grant update (perfil_para, mostrar_inicial, mostrar_foto, mostrar_zona, mostrar_presentacion, mostrar_incorporacion)
  on public.preferencias_privacidad to authenticated;

create policy "Cualquiera lee las versiones de los documentos" on public.documentos_legales
  for select to anon, authenticated using (true);

create policy "Cada persona lee su perfil" on public.perfiles
  for select to authenticated using (id = (select auth.uid()));
create policy "Cada persona edita su perfil" on public.perfiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Cada persona lee sus datos privados" on public.datos_privados
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy "Cada persona edita sus datos privados" on public.datos_privados
  for update to authenticated using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));

create policy "Cada persona lee sus preferencias" on public.preferencias_privacidad
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy "Cada persona edita sus preferencias" on public.preferencias_privacidad
  for update to authenticated using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));

create policy "Cada persona lee su rol" on public.roles_usuario
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy "Cada persona lee sus aceptaciones" on public.aceptaciones
  for select to authenticated using (usuario_id = (select auth.uid()));

-- Funciones de permisos. Leen la tabla y no la credencial de la sesión, así un
-- cambio de rol vale en el momento.

create function public.es_administrador() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.roles_usuario
    where usuario_id = (select auth.uid()) and rol = 'administrador'
  );
$$;

create function public.tiene_permiso(permiso public.permiso_moderacion) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.roles_usuario
    where usuario_id = (select auth.uid())
      and (rol = 'administrador' or (rol = 'moderador' and tiene_permiso.permiso = any (permisos)))
  );
$$;

-- Única forma de cambiar un rol desde la aplicación. Siempre queda alguien en
-- la administración. El primer rol de administración se asigna desde el panel
-- de Supabase: ver docs/cuentas-y-seguridad.md.
create function public.asignar_rol(
  usuario uuid,
  nuevo_rol public.rol_usuario,
  nuevos_permisos public.permiso_moderacion[] default '{}'
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  -- Un cambio de rol por vez: dos personas no se pueden quitar el rol a la vez.
  lock table public.roles_usuario in share row exclusive mode;
  if not public.es_administrador() then
    raise exception 'Solo la administración puede asignar roles.' using errcode = 'insufficient_privilege';
  end if;
  update public.roles_usuario
  set rol = nuevo_rol,
      permisos = case when nuevo_rol = 'moderador' then coalesce(nuevos_permisos, '{}') else '{}' end,
      asignado_por = auth.uid(),
      asignado_en = now()
  where usuario_id = usuario;
  if not found then
    raise exception 'No existe esa cuenta.' using errcode = 'no_data_found';
  end if;
  if not exists (select 1 from public.roles_usuario where rol = 'administrador') then
    raise exception 'Tiene que quedar al menos una persona en la administración.' using errcode = 'check_violation';
  end if;
end;
$$;

-- Lo que otras personas pueden ver de un perfil. Es la única lectura pública:
-- pide los identificadores (hasta 50), así nadie puede listar a los vecinos.
create function public.perfiles_visibles(ids uuid[])
returns table (
  id uuid,
  nombre_visible text,
  inicial_apellido text,
  zona text,
  presentacion text,
  foto text,
  creado_en date,
  residencia_verificada boolean
)
language sql stable security definer set search_path = ''
as $$
  select p.id,
    p.nombre_visible,
    case when pr.mostrar_inicial then p.inicial_apellido end,
    case when v.detalle and pr.mostrar_zona then p.zona end,
    case when v.detalle and pr.mostrar_presentacion then p.presentacion end,
    case when v.detalle and pr.mostrar_foto then p.foto end,
    case when v.detalle and pr.mostrar_incorporacion then (p.creado_en at time zone 'America/Argentina/Salta')::date end,
    p.residencia_verificada_en is not null
  from public.perfiles p
  join public.preferencias_privacidad pr on pr.usuario_id = p.id
  cross join lateral (
    select pr.perfil_para = 'todos' or (select auth.uid()) is not null as detalle
  ) v
  where p.id = any (ids[1:50]);
$$;

-- Para las cuentas que no pasaron por el formulario de registro.
create function public.completar_registro(datos jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Hace falta ingresar.' using errcode = 'insufficient_privilege';
  end if;
  if exists (select 1 from public.perfiles where id = auth.uid()) then
    raise exception 'El registro ya está completo.' using errcode = 'unique_violation';
  end if;
  perform privado.crear_vecino(auth.uid(), datos);
end;
$$;

-- Registra la aceptación cuando cambian los documentos. La versión tiene que
-- ser la vigente y la fecha la pone el servidor.
create function public.aceptar_documentos(terminos text, privacidad text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Hace falta ingresar.' using errcode = 'insufficient_privilege';
  end if;
  if terminos is distinct from privado.version_vigente('terminos')
    or privacidad is distinct from privado.version_vigente('privacidad') then
    raise exception 'Los documentos cambiaron. Recargá la página para leer la versión vigente.' using errcode = 'check_violation';
  end if;
  insert into public.aceptaciones (usuario_id, documento, version)
  values (auth.uid(), 'terminos', terminos), (auth.uid(), 'privacidad', privacidad)
  on conflict do nothing;
end;
$$;

-- Borra la cuenta de quien la llama, y nada más. Todas las tablas dependen de
-- auth.users, así que sus datos se borran en la misma operación.
-- Exige haber escrito la contraseña hace menos de 5 minutos: lo dice la
-- credencial firmada por Supabase Auth y no se puede inventar en el navegador.
create function public.eliminar_mi_cuenta() returns void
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
  if public.es_administrador()
    and not exists (select 1 from public.roles_usuario where rol = 'administrador' and usuario_id <> cuenta) then
    raise exception 'Sos la única persona en la administración. Asigná ese rol a otra antes de eliminar tu cuenta.'
      using errcode = 'check_violation';
  end if;
  -- Los archivos se borran desde la página, con la API de Storage. Si quedara
  -- alguno, la cuenta no se elimina.
  if exists (
    select 1 from storage.objects
    where bucket_id = 'avatares' and (storage.foldername(name))[1] = cuenta::text
  ) then
    raise exception 'Primero hay que borrar la foto de perfil.' using errcode = 'check_violation';
  end if;
  delete from auth.users where id = cuenta;
end;
$$;

-- PostgreSQL deja ejecutar cualquier función nueva: se quita y se permite una por una.
revoke execute on all functions in schema privado from public, anon, authenticated;
revoke execute on function
  public.es_administrador(),
  public.tiene_permiso(public.permiso_moderacion),
  public.asignar_rol(uuid, public.rol_usuario, public.permiso_moderacion[]),
  public.perfiles_visibles(uuid[]),
  public.completar_registro(jsonb),
  public.aceptar_documentos(text, text),
  public.eliminar_mi_cuenta()
  from public, anon, authenticated;
grant execute on function public.perfiles_visibles(uuid[]) to anon, authenticated;
grant execute on function
  public.es_administrador(),
  public.tiene_permiso(public.permiso_moderacion),
  public.asignar_rol(uuid, public.rol_usuario, public.permiso_moderacion[]),
  public.completar_registro(jsonb),
  public.aceptar_documentos(text, text),
  public.eliminar_mi_cuenta()
  to authenticated;

-- Las restricciones de perfiles usan esta función con el rol de quien edita.
grant execute on function privado.texto_publico_valido(text) to authenticated;
