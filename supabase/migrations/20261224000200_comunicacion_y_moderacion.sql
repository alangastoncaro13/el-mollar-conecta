-- Conversaciones, notificaciones, bloqueos, reportes, comunicados y registro de
-- moderación. Después, los permisos de todas las tablas nuevas.

create type public.tipo_notificacion as enum (
  'solicitud', 'respuesta', 'mensaje', 'cambio', 'cancelacion', 'inscripcion', 'emprendimiento', 'comunicado', 'moderacion'
);
create type public.motivo_reporte as enum (
  'enganosa', 'spam', 'inapropiado', 'estafa', 'acoso', 'datos_personales', 'prohibido', 'otro'
);
create type public.estado_reporte as enum ('pendiente', 'en_revision', 'resuelto', 'desestimado');

-- Una conversación es siempre sobre una publicación o un emprendimiento. Si se
-- borran, queda el asunto.
create table public.conversaciones (
  id uuid primary key default gen_random_uuid(),
  publicacion_id uuid references public.publicaciones (id) on delete set null,
  emprendimiento_id text references public.emprendimientos (id) on delete set null,
  interesado_id uuid references public.perfiles (id) on delete set null,
  asunto text not null check (char_length(asunto) between 1 and 90),
  ultimo_en timestamptz not null default now(),
  creado_en timestamptz not null default now(),
  check (num_nonnulls(publicacion_id, emprendimiento_id) <= 1),
  unique (publicacion_id, interesado_id),
  unique (emprendimiento_id, interesado_id)
);
create index conversaciones_interesado on public.conversaciones (interesado_id);

create table public.participantes (
  conversacion_id uuid not null references public.conversaciones (id) on delete cascade,
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  leido_hasta timestamptz not null default '-infinity',
  primary key (conversacion_id, usuario_id)
);
create index participantes_usuario on public.participantes (usuario_id);

create table public.mensajes (
  id bigint generated always as identity primary key,
  conversacion_id uuid not null references public.conversaciones (id) on delete cascade,
  autor_id uuid not null references public.perfiles (id) on delete cascade,
  texto text not null check (char_length(btrim(texto)) between 1 and 1000),
  creado_en timestamptz not null default clock_timestamp()
);
create index mensajes_conversacion on public.mensajes (conversacion_id, id desc);
create index mensajes_autor on public.mensajes (autor_id, creado_en desc);

create table public.bloqueos (
  usuario_id uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  bloqueado_id uuid not null references public.perfiles (id) on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (usuario_id, bloqueado_id),
  check (usuario_id <> bloqueado_id)
);
create index bloqueos_bloqueado on public.bloqueos (bloqueado_id);

create table public.notificaciones (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  tipo public.tipo_notificacion not null,
  mensaje text not null check (char_length(mensaje) between 1 and 300),
  -- Página del sitio a la que lleva, nunca una dirección externa.
  enlace text not null default '' check (enlace = '' or enlace ~ '^[a-z-]+\.html[?#a-zA-Z0-9=/&_-]*$'),
  leida_en timestamptz,
  -- Para cuando haya un servicio de correo o avisos en el teléfono: un proceso
  -- tomará las que tengan este campo vacío y la preferencia activada.
  enviada_en timestamptz,
  creado_en timestamptz not null default now()
);
create index notificaciones_usuario on public.notificaciones (usuario_id, creado_en desc);
create index notificaciones_pendientes on public.notificaciones (usuario_id) where leida_en is null;

create table public.preferencias_notificaciones (
  usuario_id uuid primary key default auth.uid() references public.perfiles (id) on delete cascade,
  silenciadas public.tipo_notificacion[] not null default '{}'
    -- Las de moderación avisan medidas sobre la propia cuenta: no se silencian.
    check (not 'moderacion' = any (silenciadas)),
  por_correo boolean not null default false,
  por_push boolean not null default false,
  actualizado_en timestamptz not null default now()
);

create table public.reportes (
  id bigint generated always as identity primary key,
  autor_id uuid references public.perfiles (id) on delete set null,
  sobre text not null check (sobre in ('publicacion', 'persona', 'emprendimiento', 'conversacion')),
  publicacion_id uuid references public.publicaciones (id) on delete set null,
  emprendimiento_id text references public.emprendimientos (id) on delete set null,
  conversacion_id uuid references public.conversaciones (id) on delete set null,
  reportado_id uuid references public.perfiles (id) on delete set null,
  motivo public.motivo_reporte not null,
  detalle text not null default '' check (char_length(detalle) <= 500),
  -- Cómo estaba al reportarla: si la cambian o la borran, se sabe qué decía.
  copia text not null default '' check (char_length(copia) <= 1500),
  estado public.estado_reporte not null default 'pendiente',
  resolucion text check (char_length(resolucion) <= 500),
  atendido_por uuid references public.perfiles (id) on delete set null,
  atendido_en timestamptz,
  creado_en timestamptz not null default clock_timestamp(),
  check (estado in ('pendiente', 'en_revision') or resolucion is not null)
);
create index reportes_estado on public.reportes (estado, creado_en);
create index reportes_autor on public.reportes (autor_id, creado_en desc);
create index reportes_reportado on public.reportes (reportado_id);
create index reportes_publicacion on public.reportes (publicacion_id);
create index reportes_emprendimiento on public.reportes (emprendimiento_id);
create index reportes_conversacion on public.reportes (conversacion_id);
create index reportes_atendido_por on public.reportes (atendido_por);

-- Solo se agrega: ninguna función lo modifica ni lo borra.
create table public.registro_moderacion (
  id bigint generated always as identity primary key,
  actor_id uuid references public.perfiles (id) on delete set null,
  accion text not null check (accion ~ '^[a-z_]{3,40}$'),
  usuario_id uuid references public.perfiles (id) on delete set null,
  objetivo text not null default '' check (char_length(objetivo) <= 200),
  motivo text not null default '' check (char_length(motivo) <= 500),
  creado_en timestamptz not null default now()
);
create index registro_moderacion_fecha on public.registro_moderacion (creado_en desc);
create index registro_moderacion_usuario on public.registro_moderacion (usuario_id, creado_en desc);
create index registro_moderacion_actor on public.registro_moderacion (actor_id);

-- Los emite la administración del sitio. No son avisos oficiales del barrio ni
-- de una autoridad, y la página lo aclara en cada uno.
create table public.comunicados (
  id bigint generated always as identity primary key,
  comunidad_id text not null default 'el-mollar' references public.comunidades (id),
  tipo text not null check (tipo in ('servicios', 'circulacion', 'comunidad', 'novedades', 'actividades', 'informacion')),
  titulo text not null check (char_length(btrim(titulo)) between 3 and 90),
  cuerpo text not null check (char_length(btrim(cuerpo)) between 3 and 1500),
  autor_id uuid references public.perfiles (id) on delete set null,
  publica_en timestamptz not null default now(),
  vence_en timestamptz not null,
  retirado_en timestamptz,
  creado_en timestamptz not null default now(),
  check (vence_en > publica_en)
);
create index comunicados_comunidad on public.comunicados (comunidad_id);
create index comunicados_autor on public.comunicados (autor_id);

create trigger preferencias_notificaciones_actualizacion before update on public.preferencias_notificaciones
  for each row execute function privado.marcar_actualizacion();

-- Permisos
--
-- Todas las tablas tienen RLS y arrancan cerradas. Las que tienen una política
-- acá se usan directo desde la página. A las demás se llega solo por funciones,
-- que comprueban quién las llama: publicaciones, solicitudes, conversaciones,
-- mensajes, reportes, emprendimientos y moderación.

do $$
declare tabla text;
begin
  foreach tabla in array array[
    'comunidades', 'configuracion', 'categorias', 'suspensiones', 'emprendimientos', 'emprendimientos_internos', 'emprendimiento_responsables',
    'publicaciones', 'viajes', 'ayudas', 'clasificados', 'actividades', 'puntos_encuentro', 'novedades_actividad', 'imagenes',
    'solicitudes', 'favoritos', 'conversaciones', 'participantes', 'mensajes', 'bloqueos', 'notificaciones',
    'preferencias_notificaciones', 'reportes', 'registro_moderacion', 'comunicados'
  ] loop
    execute format('alter table public.%I enable row level security', tabla);
    execute format('revoke all on public.%I from public, anon, authenticated', tabla);
  end loop;
end;
$$;

grant select on public.comunidades, public.categorias, public.comunicados to anon, authenticated;
create policy "Cualquiera lee las comunidades" on public.comunidades
  for select to anon, authenticated using (true);
create policy "Cualquiera lee las categorías" on public.categorias
  for select to anon, authenticated using (true);
create policy "Cualquiera lee los comunicados vigentes" on public.comunicados
  for select to anon, authenticated
  using (retirado_en is null and publica_en <= now() and vence_en > now());

grant select on public.suspensiones to authenticated;
create policy "Cada persona lee su suspensión" on public.suspensiones
  for select to authenticated using (usuario_id = (select auth.uid()));

grant select, delete on public.favoritos to authenticated;
grant insert (publicacion_id) on public.favoritos to authenticated;
create policy "Cada persona lee sus favoritos" on public.favoritos
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy "Cada persona guarda sus favoritos" on public.favoritos
  for insert to authenticated with check (usuario_id = (select auth.uid()));
create policy "Cada persona quita sus favoritos" on public.favoritos
  for delete to authenticated using (usuario_id = (select auth.uid()));

grant select, delete on public.bloqueos to authenticated;
grant insert (bloqueado_id) on public.bloqueos to authenticated;
create policy "Cada persona lee sus bloqueos" on public.bloqueos
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy "Cada persona bloquea" on public.bloqueos
  for insert to authenticated with check (usuario_id = (select auth.uid()));
create policy "Cada persona desbloquea" on public.bloqueos
  for delete to authenticated using (usuario_id = (select auth.uid()));

grant select on public.notificaciones to authenticated;
grant update (leida_en) on public.notificaciones to authenticated;
create policy "Cada persona lee sus notificaciones" on public.notificaciones
  for select to authenticated using (usuario_id = (select auth.uid()) and creado_en <= now());
create policy "Cada persona marca sus notificaciones" on public.notificaciones
  for update to authenticated using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));

grant select on public.preferencias_notificaciones to authenticated;
grant insert (silenciadas), update (silenciadas) on public.preferencias_notificaciones to authenticated;
create policy "Cada persona lee sus preferencias de avisos" on public.preferencias_notificaciones
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy "Cada persona crea sus preferencias de avisos" on public.preferencias_notificaciones
  for insert to authenticated with check (usuario_id = (select auth.uid()));
create policy "Cada persona cambia sus preferencias de avisos" on public.preferencias_notificaciones
  for update to authenticated using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));
