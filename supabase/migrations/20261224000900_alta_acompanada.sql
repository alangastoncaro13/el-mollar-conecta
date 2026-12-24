-- Alta acompañada: sumar vecinos de a uno mientras el registro general está cerrado.
--
-- La administración prepara la ficha con lo que habló con la persona y crea una
-- invitación. Quien la recibe elige su contraseña y queda a cargo de su
-- emprendimiento, que se publica recién cuando lo autoriza y se aprueba.
--
-- La cuenta la crea supabase/functions/aceptar-invitacion. Acá se decide si la
-- invitación vale, en la misma operación en la que nace la cuenta.

insert into public.configuracion (clave, valor, descripcion) values
  ('dias_de_invitacion', 7, 'Días que dura el enlace de una invitación');

create table public.invitaciones (
  id uuid primary key default gen_random_uuid(),
  -- El código viaja solo en el enlace. Acá queda su huella: quien lea la tabla no
  -- puede usar una invitación.
  huella bytea not null unique,
  -- Para reconocerla en el panel. Se borra cuando se usa.
  para text check (char_length(btrim(para)) between 2 and 60),
  emprendimiento_id text references public.emprendimientos (id) on delete cascade,
  creada_por uuid not null references public.perfiles (id) on delete cascade,
  creada_en timestamptz not null default now(),
  vence_en timestamptz not null,
  usada_en timestamptz,
  cuenta_id uuid unique references public.perfiles (id) on delete cascade,
  check ((usada_en is null) = (cuenta_id is null))
);
create index invitaciones_emprendimiento on public.invitaciones (emprendimiento_id);
create index invitaciones_creada_por on public.invitaciones (creada_por);
alter table public.invitaciones enable row level security;
revoke all on public.invitaciones from public, anon, authenticated;

create function privado.huella(codigo text) returns bytea
language sql immutable set search_path = ''
as $$ select sha256(convert_to(coalesce(codigo, ''), 'UTF8')) $$;

-- La invitación, si todavía sirve. No vale si quien la creó dejó la administración o
-- si el emprendimiento ya tiene otro responsable.
create function privado.buscar_invitacion(codigo text) returns public.invitaciones
language sql stable security definer set search_path = ''
as $$
  select i.* from public.invitaciones i join public.roles_usuario r on r.usuario_id = i.creada_por
  where i.huella = privado.huella(codigo) and i.usada_en is null and i.vence_en > now()
    and r.rol = 'administrador' and privado.cuenta_activa(i.creada_por)
    and not exists (select 1 from public.emprendimiento_responsables e where e.emprendimiento_id = i.emprendimiento_id);
$$;

-- Devuelve el código. Es la única vez que se ve.
create function public.crear_invitacion(p_para text, p_emprendimiento text default null) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := privado.exigir_administracion();
  codigo text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  e_nombre text;
begin
  if char_length(btrim(coalesce(p_para, ''))) not between 2 and 60 then
    raise exception 'Escribí para quién es, de 2 a 60 caracteres.' using errcode = 'P0001';
  end if;
  if p_emprendimiento is not null then
    select nombre into e_nombre from public.emprendimientos where id = p_emprendimiento for update;
    if e_nombre is null then raise exception 'No encontramos este emprendimiento.' using errcode = 'P0001'; end if;
    if exists (select 1 from public.emprendimiento_responsables where emprendimiento_id = p_emprendimiento) then
      raise exception 'Este emprendimiento ya tiene responsable.' using errcode = 'P0001';
    end if;
    -- La nueva reemplaza a la anterior: nunca hay dos enlaces para lo mismo.
    delete from public.invitaciones where emprendimiento_id = p_emprendimiento and usada_en is null;
  end if;
  delete from public.invitaciones where usada_en is null and vence_en < now();
  if (select count(*) from public.invitaciones where usada_en is null) >= 50 then
    raise exception 'Hay demasiadas invitaciones sin usar. Anulá alguna.' using errcode = 'P0001';
  end if;
  insert into public.invitaciones (huella, para, emprendimiento_id, creada_por, vence_en)
  values (privado.huella(codigo), btrim(p_para), p_emprendimiento, yo, now() + make_interval(days => greatest(privado.limite('dias_de_invitacion'), 1)));
  perform privado.registrar('crear_invitacion', '', null, coalesce(e_nombre, 'Sin emprendimiento'));
  return codigo;
end;
$$;

create function public.anular_invitacion(p_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform privado.exigir_administracion();
  delete from public.invitaciones where id = p_id and usada_en is null;
  if not found then raise exception 'Esta invitación ya se usó o se anuló.' using errcode = 'P0001'; end if;
  perform privado.registrar('anular_invitacion', '');
end;
$$;

create function public.admin_invitaciones() returns setof jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform privado.exigir_administracion();
  return query
    select jsonb_build_object('id', i.id, 'para', coalesce(i.para, privado.nombre_de(i.cuenta_id)), 'emprendimiento', e.nombre,
      'creada_en', i.creada_en, 'vence_en', i.vence_en, 'usada_en', i.usada_en, 'vencida', i.usada_en is null and i.vence_en < now())
    from public.invitaciones i left join public.emprendimientos e on e.id = i.emprendimiento_id
    order by i.usada_en is not null, i.creada_en desc limit 100;
end;
$$;

-- La llama solo la función del servidor, para mostrar la invitación antes de usarla.
create function public.invitacion_vigente(p_codigo text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('emprendimiento', e.nombre, 'emprendimiento_id', e.id)
  from privado.buscar_invitacion(p_codigo) i left join public.emprendimientos e on e.id = i.emprendimiento_id
  where i.id is not null;
$$;

-- Marca la invitación y deja el emprendimiento a nombre de la cuenta. Si dos
-- personas la usan a la vez, la segunda espera, la encuentra usada y falla.
create function privado.usar_invitacion(cuenta uuid, codigo text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  i public.invitaciones;
  e_nombre text;
begin
  perform 1 from public.invitaciones where huella = privado.huella(codigo) for update;
  i := privado.buscar_invitacion(codigo);
  if i.id is null then raise exception 'La invitación venció, se anuló o ya se usó.' using errcode = 'P0001'; end if;
  update public.invitaciones set usada_en = now(), cuenta_id = cuenta, para = null where id = i.id;
  if i.emprendimiento_id is not null then
    insert into public.emprendimiento_responsables (emprendimiento_id, usuario_id) values (i.emprendimiento_id, cuenta);
    select nombre into e_nombre from public.emprendimientos where id = i.emprendimiento_id;
  end if;
  -- Acá no hay una sesión: quien actúa es la cuenta que se está creando.
  insert into public.registro_moderacion (actor_id, accion, motivo, usuario_id, objetivo)
  values (cuenta, 'usar_invitacion', '', cuenta, coalesce(e_nombre, ''));
  perform privado.avisar(i.creada_por, 'moderacion', privado.nombre_de(cuenta) || ' aceptó tu invitación' || coalesce(' y quedó a cargo de "' || e_nombre || '"', '') || '.', 'admin.html#invitaciones');
end;
$$;

-- Igual que antes, más la invitación. Un código que no vale impide crear la cuenta.
create or replace function privado.al_crear_cuenta() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.raw_user_meta_data ? 'registro' then
    perform privado.crear_vecino(new.id, new.raw_user_meta_data -> 'registro');
    if new.raw_user_meta_data -> 'registro' ? 'invitacion' then
      perform privado.usar_invitacion(new.id, new.raw_user_meta_data -> 'registro' ->> 'invitacion');
    end if;
    update auth.users set raw_user_meta_data = raw_user_meta_data - 'registro' where id = new.id;
  end if;
  return null;
end;
$$;

-- Correo
--
-- Quien entra con una invitación no pasó por el enlace de confirmación. Su cuenta
-- funciona, pero el sitio no puede decir que comprobó ese correo.

create function privado.correo_comprobado(cuenta uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from auth.users where id = cuenta and email_confirmed_at is not null)
    and not exists (select 1 from public.invitaciones where cuenta_id = cuenta);
$$;

create function public.mi_correo_comprobado() returns boolean
language sql stable security definer set search_path = ''
as $$ select privado.correo_comprobado((select auth.uid())) $$;

create or replace function public.admin_usuarios(p_buscar text default '', p_desde integer default 0) returns setof jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform privado.exigir_permiso('suspender_cuentas');
  return query
    select jsonb_build_object(
      'id', p.id, 'nombre', p.nombre_visible || ' ' || p.inicial_apellido || '.', 'zona', p.zona, 'creado_en', p.creado_en,
      'correo_confirmado', privado.correo_comprobado(p.id), 'verificada', p.residencia_verificada_en is not null,
      'rol', r.rol, 'permisos', r.permisos,
      'suspension', (select jsonb_build_object('motivo', s.motivo, 'hasta', s.hasta) from public.suspensiones s where s.usuario_id = p.id and (s.hasta is null or s.hasta > now())),
      'reportes', (select count(*) from public.reportes x where x.reportado_id = p.id))
    from public.perfiles p join public.roles_usuario r on r.usuario_id = p.id
    where privado.normalizar(p.nombre_visible) like '%' || replace(replace(privado.normalizar(p_buscar), '%', ''), '_', '') || '%'
    order by p.creado_en desc limit 50 offset greatest(p_desde, 0);
end;
$$;

-- Fichas preparadas por la administración
--
-- Una ficha preparada no se puede publicar hasta que su responsable la revise y
-- autorice, con el mismo formulario de siempre.

alter table public.emprendimientos add column preparada boolean not null default false;

create function public.preparar_emprendimiento(p_datos jsonb) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := privado.exigir_administracion();
  portada text := nullif(p_datos ->> 'portada', '');
  nuevo text := left(btrim(regexp_replace(privado.normalizar(p_datos ->> 'nombre'), '[^a-z0-9]+', '-', 'g'), '-'), 50);
begin
  if portada is not null and (split_part(portada, '/', 1) <> yo::text
    or not exists (select 1 from storage.objects where bucket_id = 'publicaciones' and name = portada)) then
    raise exception 'No encontramos la imagen. Volvé a elegirla.' using errcode = 'P0001';
  end if;
  nuevo := btrim(nuevo, '-');
  if char_length(nuevo) < 2 then nuevo := 'emprendimiento'; end if;
  if exists (select 1 from public.emprendimientos where id = nuevo) then nuevo := nuevo || '-' || substr(gen_random_uuid()::text, 1, 6); end if;
  insert into public.emprendimientos (id, nombre, categoria, resumen, estado, preparada)
  values (nuevo, btrim(p_datos ->> 'nombre'), p_datos ->> 'categoria', btrim(p_datos ->> 'resumen'), 'cambios_solicitados', true);
  perform privado.aplicar_ficha(nuevo, p_datos);
  perform privado.registrar('preparar_emprendimiento', '', null, btrim(p_datos ->> 'nombre'));
  return nuevo;
end;
$$;

-- Si la persona al final no se suma, no queda nada suyo guardado. Devuelve la
-- imagen, para borrarla también.
create function public.descartar_ficha(p_id text) returns text
language plpgsql security definer set search_path = ''
as $$
declare e public.emprendimientos;
begin
  perform privado.exigir_administracion();
  select * into e from public.emprendimientos where id = p_id for update;
  if e.id is null or not e.preparada or exists (select 1 from public.emprendimiento_responsables where emprendimiento_id = e.id) then
    raise exception 'Solo se puede descartar una ficha preparada que todavía no tiene responsable.' using errcode = 'P0001';
  end if;
  delete from public.emprendimientos where id = e.id;
  perform privado.registrar('descartar_ficha', '');
  return e.portada;
end;
$$;

create function privado.autorizar_ficha() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.emprendimientos set preparada = false where id = new.emprendimiento_id and preparada;
  return null;
end;
$$;
create trigger emprendimientos_internos_autoriza after insert or update on public.emprendimientos_internos
  for each row execute function privado.autorizar_ficha();

create function privado.exigir_autorizacion() returns trigger
language plpgsql set search_path = ''
as $$
begin
  raise exception 'Falta que su responsable la revise y autorice la publicación.' using errcode = 'P0001';
end;
$$;
create trigger emprendimientos_autorizacion before update on public.emprendimientos
  for each row when (new.preparada and new.estado = 'aprobado') execute function privado.exigir_autorizacion();

-- Permisos: todo cerrado y se abre una por una.
revoke execute on function privado.huella(text), privado.buscar_invitacion(text), privado.usar_invitacion(uuid, text),
  privado.correo_comprobado(uuid), privado.autorizar_ficha(), privado.exigir_autorizacion() from public, anon, authenticated;
revoke execute on function public.crear_invitacion(text, text), public.anular_invitacion(uuid), public.admin_invitaciones(),
  public.invitacion_vigente(text), public.mi_correo_comprobado(), public.preparar_emprendimiento(jsonb), public.descartar_ficha(text)
  from public, anon, authenticated;
grant execute on function public.crear_invitacion(text, text), public.anular_invitacion(uuid), public.admin_invitaciones(),
  public.mi_correo_comprobado(), public.preparar_emprendimiento(jsonb), public.descartar_ficha(text) to authenticated;
grant execute on function public.invitacion_vigente(text) to service_role;
