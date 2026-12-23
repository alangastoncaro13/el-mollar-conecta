-- Cuentas y perfiles de vecinos: tablas, validaciones y altas.
--
-- Las cuentas y contraseñas las administra Supabase Auth (auth.users). Acá se
-- guarda lo demás, siempre con el mismo identificador de la cuenta.
-- Los permisos están en la migración siguiente.

-- Funciones internas: este esquema no se publica en la API.
create schema if not exists privado;
revoke all on schema privado from public;

create type public.rol_usuario as enum ('usuario', 'moderador', 'administrador');
create type public.permiso_moderacion as enum (
  'ver_reportes', 'ocultar_publicaciones', 'suspender_cuentas', 'revisar_emprendimientos'
);
create type public.documento_legal as enum ('terminos', 'privacidad');
create type public.audiencia_perfil as enum ('todos', 'cuentas');

-- Primer control de los textos que ven otras personas. No reemplaza la
-- moderación: evita que un correo o un teléfono queden a la vista por descuido.
create function privado.texto_publico_valido(valor text) returns boolean
language sql immutable set search_path = ''
as $$
  select valor is null
    or (valor !~ '\S+@\S+\.\S+' and valor !~ '(\d[\s.()-]*){7,}');
$$;

-- Lo que pueden llegar a ver otras personas, según las preferencias.
create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre_visible text not null
    check (nombre_visible = btrim(nombre_visible) and char_length(nombre_visible) between 2 and 40)
    check (privado.texto_publico_valido(nombre_visible)),
  -- La calcula un disparador a partir del apellido, que es privado.
  inicial_apellido text not null check (char_length(inicial_apellido) = 1),
  zona text not null
    check (zona = btrim(zona) and char_length(zona) between 2 and 60)
    check (privado.texto_publico_valido(zona)),
  presentacion text
    check (char_length(presentacion) between 1 and 300)
    check (privado.texto_publico_valido(presentacion)),
  -- Ruta en el depósito "avatares": <id de la cuenta>/<nombre>.
  foto text check (foto ~ ('^' || id::text || '/[0-9a-f-]{36}\.(webp|jpg)$')),
  -- Vacía hasta que exista un procedimiento real para comprobar la residencia.
  -- No la puede cambiar nadie desde la página. Confirmar el correo no la completa.
  residencia_verificada_en timestamptz,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

-- Solo lo ve su dueño. El correo no se copia: está en auth.users.
create table public.datos_privados (
  usuario_id uuid primary key references public.perfiles (id) on delete cascade,
  nombre text not null check (nombre = btrim(nombre) and char_length(nombre) between 2 and 60),
  apellido text not null check (apellido = btrim(apellido) and char_length(apellido) between 2 and 60),
  telefono text check (telefono ~ '^\+?[0-9 ()-]{6,24}$'),
  mayoria_de_edad_declarada_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table public.preferencias_privacidad (
  usuario_id uuid primary key references public.perfiles (id) on delete cascade,
  -- 'cuentas': el detalle lo ven solo quienes ingresaron. 'todos': cualquiera.
  perfil_para public.audiencia_perfil not null default 'cuentas',
  mostrar_inicial boolean not null default true,
  mostrar_foto boolean not null default true,
  mostrar_zona boolean not null default true,
  mostrar_presentacion boolean not null default true,
  mostrar_incorporacion boolean not null default true,
  actualizado_en timestamptz not null default now()
);

create table public.roles_usuario (
  usuario_id uuid primary key references public.perfiles (id) on delete cascade,
  rol public.rol_usuario not null default 'usuario',
  -- Qué puede hacer un moderador. La administración puede todo.
  permisos public.permiso_moderacion[] not null default '{}',
  asignado_por uuid references public.perfiles (id) on delete set null,
  asignado_en timestamptz not null default now(),
  check (rol = 'moderador' or permisos = '{}')
);

-- Versiones publicadas de los términos y la política de privacidad.
create table public.documentos_legales (
  documento public.documento_legal not null,
  version text not null check (version ~ '^\d{4}-\d{2}-\d{2}$'),
  vigente_desde timestamptz not null default now(),
  primary key (documento, version)
);

create table public.aceptaciones (
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  documento public.documento_legal not null,
  version text not null,
  aceptado_en timestamptz not null default now(),
  primary key (usuario_id, documento, version),
  foreign key (documento, version) references public.documentos_legales (documento, version)
);

insert into public.documentos_legales (documento, version) values
  ('terminos', '2026-12-23'),
  ('privacidad', '2026-12-23');

-- Disparadores

create function privado.marcar_actualizacion() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

create trigger perfiles_actualizacion before update on public.perfiles
  for each row execute function privado.marcar_actualizacion();
create trigger datos_privados_actualizacion before update on public.datos_privados
  for each row execute function privado.marcar_actualizacion();
create trigger preferencias_actualizacion before update on public.preferencias_privacidad
  for each row execute function privado.marcar_actualizacion();

create function privado.actualizar_inicial() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.perfiles set inicial_apellido = upper(left(new.apellido, 1))
  where id = new.usuario_id;
  return null;
end;
$$;

create trigger datos_privados_inicial after update of apellido on public.datos_privados
  for each row execute function privado.actualizar_inicial();

-- Altas

create function privado.version_vigente(doc public.documento_legal) returns text
language sql stable set search_path = ''
as $$
  select version from public.documentos_legales
  where documento = doc and vigente_desde <= now()
  order by vigente_desde desc, version desc limit 1;
$$;

-- Crea todo lo que acompaña a una cuenta. Si falta un dato obligatorio, falla.
-- El rol es siempre 'usuario': lo que llegue en "datos" sobre roles se ignora.
create function privado.crear_vecino(cuenta uuid, datos jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_nombre text := btrim(coalesce(datos ->> 'nombre', ''));
  v_apellido text := btrim(coalesce(datos ->> 'apellido', ''));
begin
  if datos ->> 'mayor_de_edad' is distinct from 'true' then
    raise exception 'Falta confirmar la mayoría de edad.' using errcode = 'check_violation';
  end if;
  if datos ->> 'terminos' is distinct from privado.version_vigente('terminos')
    or datos ->> 'privacidad' is distinct from privado.version_vigente('privacidad') then
    raise exception 'Falta aceptar la versión vigente de los términos y la política de privacidad.'
      using errcode = 'check_violation';
  end if;

  insert into public.perfiles (id, nombre_visible, inicial_apellido, zona)
  values (cuenta, left(v_nombre, 40), upper(left(v_apellido, 1)), btrim(coalesce(datos ->> 'zona', '')));
  insert into public.datos_privados (usuario_id, nombre, apellido, telefono)
  values (cuenta, v_nombre, v_apellido, nullif(btrim(coalesce(datos ->> 'telefono', '')), ''));
  insert into public.preferencias_privacidad (usuario_id) values (cuenta);
  insert into public.roles_usuario (usuario_id) values (cuenta);
  insert into public.aceptaciones (usuario_id, documento, version) values
    (cuenta, 'terminos', datos ->> 'terminos'),
    (cuenta, 'privacidad', datos ->> 'privacidad');
end;
$$;

-- El formulario de registro manda los datos junto con la cuenta y acá pasan a
-- sus tablas.
-- Las cuentas sin esos datos (por ejemplo, con Google más adelante) se crean
-- igual y los completan al ingresar, con completar_registro().
create function privado.al_crear_cuenta() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.raw_user_meta_data ? 'registro' then
    perform privado.crear_vecino(new.id, new.raw_user_meta_data -> 'registro');
    update auth.users set raw_user_meta_data = raw_user_meta_data - 'registro' where id = new.id;
  end if;
  return null;
end;
$$;

create trigger al_crear_cuenta after insert on auth.users
  for each row execute function privado.al_crear_cuenta();

-- Supabase Auth guarda además una copia de esos datos en auth.identities y la
-- vuelve a escribir en auth.users. Se borran las dos: si no, el apellido y el
-- teléfono viajarían dentro de cada credencial de la sesión.
create function privado.limpiar_datos_de_registro() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update auth.identities set identity_data = identity_data - 'registro'
  where user_id = new.id and identity_data ? 'registro';
  update auth.users set raw_user_meta_data = raw_user_meta_data - 'registro' where id = new.id;
  return null;
end;
$$;

create trigger limpiar_datos_de_registro after update of raw_user_meta_data on auth.users
  for each row when (new.raw_user_meta_data ? 'registro')
  execute function privado.limpiar_datos_de_registro();
