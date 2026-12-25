-- Consultas a la administración. Además, una conversación se borra cuando se va la
-- última persona.
--
-- No borra ni cambia datos.

create table public.consultas (
  id bigint generated always as identity primary key,
  autor_id uuid not null references public.perfiles (id) on delete cascade,
  tema text not null check (tema in ('uso', 'error', 'sugerencia', 'cuenta', 'datos')),
  texto text not null check (char_length(btrim(texto)) between 10 and 1000),
  respuesta text check (char_length(btrim(respuesta)) between 2 and 1000),
  respondida_por uuid references public.perfiles (id) on delete set null,
  respondida_en timestamptz,
  creado_en timestamptz not null default clock_timestamp(),
  check ((respuesta is null) = (respondida_en is null))
);
create index consultas_autor on public.consultas (autor_id, creado_en desc);
create index consultas_pendientes on public.consultas (id) where respuesta is null;
create index consultas_respondida_por on public.consultas (respondida_por);
alter table public.consultas enable row level security;
revoke all on public.consultas from public, anon, authenticated;

-- La puede usar una cuenta suspendida, para pedir que se revise la medida, y quien
-- todavía no aceptó la versión nueva de los términos, para preguntar por ella.
create function public.consultar_administracion(p_tema text, p_texto text) returns void
language plpgsql security definer set search_path = ''
as $$
declare yo uuid := auth.uid();
begin
  if yo is null then raise exception 'Hace falta ingresar.' using errcode = 'insufficient_privilege'; end if;
  if not exists (select 1 from public.perfiles where id = yo) then
    raise exception 'Completá tu registro en Mi perfil para continuar.' using errcode = 'insufficient_privilege';
  end if;
  if char_length(btrim(coalesce(p_texto, ''))) not between 10 and 1000 then
    raise exception 'Contanos un poco más, de 10 a 1000 caracteres.' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('consultas' || yo, 0));
  if (select count(*) from public.consultas where autor_id = yo and creado_en > now() - interval '1 day') >= 5 then
    raise exception 'Enviaste varias consultas hoy. Probá mañana.' using errcode = 'P0001';
  end if;
  insert into public.consultas (autor_id, tema, texto) values (yo, p_tema, btrim(p_texto));
  perform privado.avisar(r.usuario_id, 'moderacion', 'Hay consultas nuevas de vecinos.', 'admin.html#consultas', true)
  from public.roles_usuario r where r.rol = 'administrador';
end;
$$;

create function public.mis_consultas() returns setof jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', c.id, 'tema', c.tema, 'texto', c.texto, 'respuesta', c.respuesta, 'respondida_en', c.respondida_en, 'creado_en', c.creado_en)
  from public.consultas c where c.autor_id = auth.uid() order by c.id desc limit 50;
$$;

-- Solo la administración: quien modera no las ve.
create function public.admin_consultas(p_respondidas boolean default false) returns setof jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform privado.exigir_administracion();
  return query
    select jsonb_build_object('id', c.id, 'tema', c.tema, 'texto', c.texto, 'respuesta', c.respuesta, 'autor', privado.nombre_de(c.autor_id),
      'suspendida', not privado.cuenta_activa(c.autor_id), 'respondida_por', privado.nombre_de(c.respondida_por), 'creado_en', c.creado_en)
    from public.consultas c where (c.respuesta is not null) = p_respondidas
    order by case when p_respondidas then -c.id else c.id end limit 100;
end;
$$;

create function public.responder_consulta(p_id bigint, p_respuesta text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := privado.exigir_administracion();
  para uuid;
begin
  if char_length(btrim(coalesce(p_respuesta, ''))) not between 2 and 1000 then
    raise exception 'Escribí la respuesta, de hasta 1000 caracteres.' using errcode = 'P0001';
  end if;
  update public.consultas set respuesta = btrim(p_respuesta), respondida_por = yo, respondida_en = now()
  where id = p_id and respuesta is null returning autor_id into para;
  if para is null then raise exception 'Esa consulta ya tiene respuesta.' using errcode = 'P0001'; end if;
  perform privado.avisar(para, 'moderacion', 'La administración respondió tu consulta.', 'contacto.html#consultas');
  perform privado.registrar('responder_consulta', '', para, 'Consulta ' || p_id);
end;
$$;

-- Suma las consultas sin responder. Cambia solo esa línea.
create or replace function public.admin_resumen() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare yo uuid := privado.exigir_cuenta();
begin
  if not exists (select 1 from public.roles_usuario where usuario_id = yo and rol in ('administrador', 'moderador')) then
    raise exception 'No tenés permiso para hacer esto.' using errcode = 'insufficient_privilege';
  end if;
  return jsonb_build_object(
    'rol', (select rol from public.roles_usuario where usuario_id = yo),
    'permisos', (select case when rol = 'administrador' then to_jsonb(enum_range(null::public.permiso_moderacion)) else to_jsonb(permisos) end from public.roles_usuario where usuario_id = yo),
    'metricas', jsonb_build_object(
      'usuarios', (select count(*) from public.perfiles),
      'usuarios_activos', (select count(*) from public.perfiles p join auth.users u on u.id = p.id where u.last_sign_in_at > now() - interval '30 days'
        or exists (select 1 from auth.sessions s where s.user_id = u.id and coalesce(s.refreshed_at at time zone 'UTC', s.updated_at, s.created_at) > now() - interval '30 days')),
      'publicaciones_activas', (select count(*) from public.publicaciones p where privado.recibe_solicitudes(p)),
      'viajes', (select count(*) from public.publicaciones where modulo = 'viajes'),
      'colaboraciones', (select count(*) from public.solicitudes s join public.publicaciones p on p.id = s.publicacion_id where p.modulo = 'ayuda' and s.estado = 'aceptada'),
      'clasificados', (select count(*) from public.publicaciones where modulo = 'clasificados'),
      'actividades', (select count(*) from public.publicaciones where modulo = 'actividades'),
      'emprendimientos', (select count(*) from public.emprendimientos where estado = 'aprobado'),
      'solicitudes_pendientes', (select count(*) from public.emprendimientos where estado = 'pendiente' or propuesta is not null),
      'reportes_pendientes', (select count(*) from public.reportes where estado in ('pendiente', 'en_revision')),
      'consultas_pendientes', (select count(*) from public.consultas where respuesta is null)
    ));
end;
$$;

-- Cuando se va la última persona de una conversación, no queda nada que conservar.
create function privado.borrar_conversacion_vacia() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.conversaciones c where c.id = old.conversacion_id
    and not exists (select 1 from public.participantes p where p.conversacion_id = c.id);
  return null;
end;
$$;
create trigger participantes_ultima after delete on public.participantes
  for each row execute function privado.borrar_conversacion_vacia();

revoke execute on function privado.borrar_conversacion_vacia() from public, anon, authenticated;
revoke execute on function public.consultar_administracion(text, text), public.mis_consultas(), public.admin_consultas(boolean),
  public.responder_consulta(bigint, text) from public, anon, authenticated;
grant execute on function public.consultar_administracion(text, text), public.mis_consultas(), public.admin_consultas(boolean),
  public.responder_consulta(bigint, text) to authenticated;
