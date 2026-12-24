-- Modelo de datos de los módulos.
--
-- "publicaciones" tiene lo que comparten viajes, ayuda, clasificados y
-- actividades: autor, estado, archivo y moderación. Cada módulo suma una tabla
-- con lo propio. Así las solicitudes, imágenes, favoritos, conversaciones y
-- reportes se escriben una sola vez y con claves foráneas reales.
--
-- Los emprendimientos son comerciales y van aparte: no son publicaciones.

create type public.modulo as enum ('viajes', 'ayuda', 'clasificados', 'actividades', 'emprendimientos');
create type public.estado_solicitud as enum ('pendiente', 'aceptada', 'rechazada', 'cancelada', 'espera', 'interesada');
create type public.estado_emprendimiento as enum ('pendiente', 'cambios_solicitados', 'aprobado', 'rechazado', 'suspendido');

-- Barrios. Por ahora hay uno solo y es el valor por defecto en todas partes. Si
-- se suma otro, los datos ya saben a cuál pertenecen (docs/base-de-datos.md).
create table public.comunidades (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(id) <= 40),
  nombre text not null check (char_length(btrim(nombre)) between 2 and 60),
  localidad text not null,
  provincia text not null,
  activa boolean not null default true,
  creado_en timestamptz not null default now()
);
insert into public.comunidades (id, nombre, localidad, provincia) values ('el-mollar', 'El Mollar', 'Cerrillos', 'Salta');
alter table public.perfiles add column comunidad_id text not null default 'el-mollar' references public.comunidades (id);
create index perfiles_comunidad on public.perfiles (comunidad_id);

-- Límites que se cambian desde el panel, sin tocar el código.
create table public.configuracion (
  clave text primary key check (clave ~ '^[a-z_]{3,40}$'),
  valor integer not null check (valor between 0 and 100000),
  descripcion text not null,
  actualizado_en timestamptz not null default now()
);

create table public.categorias (
  modulo public.modulo not null,
  id text not null check (id ~ '^[a-z0-9-]{2,40}$'),
  nombre text not null check (char_length(btrim(nombre)) between 3 and 60),
  icono text not null default 'shapes' check (icono ~ '^[a-z0-9-]{2,40}$'),
  color text not null default 'arena' check (color in ('oliva', 'verde', 'salvia', 'arena', 'terracota', 'marron')),
  activa boolean not null default true,
  primary key (modulo, id)
);

-- Cuentas suspendidas. Sin fila, la cuenta está activa. El historial queda en
-- registro_moderacion.
create table public.suspensiones (
  usuario_id uuid primary key references public.perfiles (id) on delete cascade,
  motivo text not null check (char_length(btrim(motivo)) between 5 and 500),
  desde timestamptz not null default now(),
  hasta timestamptz check (hasta > desde),
  suspendida_por uuid references public.perfiles (id) on delete set null
);

-- Emprendimientos

create table public.emprendimientos (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(id) between 2 and 60),
  modulo public.modulo not null default 'emprendimientos' check (modulo = 'emprendimientos'),
  comunidad_id text not null default 'el-mollar' references public.comunidades (id),
  nombre text not null check (char_length(btrim(nombre)) between 2 and 80),
  categoria text not null,
  resumen text not null check (char_length(btrim(resumen)) between 10 and 200),
  lema text check (char_length(lema) <= 80),
  descripcion text check (char_length(descripcion) <= 1200),
  modalidad text check (char_length(modalidad) <= 300),
  ofrece text[] not null default '{}' check (cardinality(ofrece) <= 20),
  horarios text check (char_length(horarios) <= 120),
  zona text check (char_length(zona) <= 80),
  web text check (web ~ '^https://[^\s"<>]+$' and char_length(web) <= 300),
  -- Solo los autorizados por su responsable: [{ "tipo": "whatsapp", "valor": "..." }]
  contactos jsonb not null default '[]' check (jsonb_typeof(contactos) = 'array' and jsonb_array_length(contactos) <= 4),
  portada text check (portada ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'),
  icono text check (icono ~ '^[a-z0-9-]{2,40}$'),
  proxima_apertura boolean not null default false,
  estado public.estado_emprendimiento not null default 'pendiente',
  motivo_estado text check (char_length(motivo_estado) <= 500),
  -- Cambios que pidió el responsable de una ficha ya aprobada. La ficha sigue
  -- publicada como estaba hasta que se revisen.
  propuesta jsonb,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  foreign key (modulo, categoria) references public.categorias (modulo, id) on update cascade
);
create index emprendimientos_categoria on public.emprendimientos (modulo, categoria);
create index emprendimientos_estado on public.emprendimientos (estado);
create index emprendimientos_comunidad on public.emprendimientos (comunidad_id);

-- Lo que solo ven su responsable y la administración.
create table public.emprendimientos_internos (
  emprendimiento_id text primary key references public.emprendimientos (id) on delete cascade,
  responsable text not null check (char_length(btrim(responsable)) between 3 and 80),
  contacto text not null check (char_length(btrim(contacto)) between 5 and 120),
  autorizado_en timestamptz not null default now()
);

create table public.emprendimiento_responsables (
  emprendimiento_id text not null references public.emprendimientos (id) on delete cascade,
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (emprendimiento_id, usuario_id)
);
create index emprendimiento_responsables_usuario on public.emprendimiento_responsables (usuario_id);

-- Publicaciones

create table public.publicaciones (
  id uuid primary key default gen_random_uuid(),
  modulo public.modulo not null,
  comunidad_id text not null default 'el-mollar' references public.comunidades (id),
  autor_id uuid not null references public.perfiles (id) on delete cascade,
  titulo text not null check (char_length(btrim(titulo)) between 1 and 90),
  estado text not null,
  -- Cambia al renovar. creado_en no cambia nunca.
  publicada_en timestamptz not null default now(),
  archivada_en timestamptz,
  oculta_en timestamptz,
  motivo_oculta text check (char_length(motivo_oculta) <= 500),
  cambios_pedidos text check (char_length(cambios_pedidos) <= 500),
  moderada_por uuid references public.perfiles (id) on delete set null,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  unique (id, modulo),
  check ((oculta_en is null) = (motivo_oculta is null)),
  check (case modulo
    when 'viajes' then estado in ('abierta', 'cancelado', 'finalizado')
    when 'ayuda' then estado in ('abierta', 'resuelto', 'cancelado')
    when 'clasificados' then estado in ('activo', 'reservado', 'pausado', 'vendido', 'resuelto')
    when 'actividades' then estado in ('proximamente', 'abierta', 'cancelada', 'finalizada', 'buscando', 'formado', 'activo', 'inactivo')
    else false
  end)
);
create index publicaciones_comunidad on public.publicaciones (comunidad_id);
create index publicaciones_listado on public.publicaciones (modulo, publicada_en desc, id) where oculta_en is null and archivada_en is null;
create index publicaciones_autor on public.publicaciones (autor_id, creado_en desc);
create index publicaciones_moderada_por on public.publicaciones (moderada_por) where moderada_por is not null;

create table public.viajes (
  id uuid primary key,
  modulo public.modulo not null default 'viajes' check (modulo = 'viajes'),
  tipo text not null check (tipo in ('ofrece', 'necesita')),
  origen text not null check (char_length(btrim(origen)) between 2 and 40),
  destino text not null check (char_length(btrim(destino)) between 2 and 40),
  fecha date not null,
  hora time not null,
  ida_vuelta boolean not null default false,
  hora_regreso time,
  -- Días de la semana en los que se repite (0 es domingo). Vacío: una sola vez.
  dias smallint[] not null default '{}' check (dias <@ '{0,1,2,3,4,5,6}'::smallint[] and cardinality(dias) <= 7),
  lugares smallint check (lugares between 1 and 6),
  equipaje text check (equipaje in ('no', 'mano', 'valija')),
  acepta_mandados boolean not null default false,
  pasajeros smallint check (pasajeros between 1 and 6),
  flexibilidad text check (flexibilidad in ('exacto', 'media', 'hora', 'libre')),
  observaciones text not null default '' check (char_length(observaciones) <= 240),
  foreign key (id, modulo) references public.publicaciones (id, modulo) on delete cascade,
  check (lower(btrim(origen)) <> lower(btrim(destino))),
  check (hora_regreso is null or (ida_vuelta and hora_regreso > hora)),
  check (case tipo
    when 'ofrece' then lugares is not null and equipaje is not null and pasajeros is null and flexibilidad is null
    else pasajeros is not null and flexibilidad is not null and lugares is null and equipaje is null and dias = '{}' and not acepta_mandados
  end)
);

create table public.ayudas (
  id uuid primary key,
  modulo public.modulo not null default 'ayuda' check (modulo = 'ayuda'),
  tipo text not null check (tipo in ('necesita', 'ofrece')),
  categoria text not null,
  descripcion text not null check (char_length(btrim(descripcion)) between 1 and 400),
  fecha date,
  zona text not null check (char_length(btrim(zona)) between 1 and 50),
  observaciones text not null default '' check (char_length(observaciones) <= 200),
  -- Datos propios de la categoría, por ejemplo { "lugar": "..." }.
  detalles jsonb not null default '{}' check (jsonb_typeof(detalles) = 'object' and pg_column_size(detalles) < 2000),
  foreign key (id, modulo) references public.publicaciones (id, modulo) on delete cascade,
  foreign key (modulo, categoria) references public.categorias (modulo, id) on update cascade
);
create index ayudas_categoria on public.ayudas (modulo, categoria);

create table public.clasificados (
  id uuid primary key,
  modulo public.modulo not null default 'clasificados' check (modulo = 'clasificados'),
  tipo text not null check (tipo in ('vendo', 'busco', 'intercambio', 'regalo')),
  categoria text not null,
  descripcion text not null check (char_length(btrim(descripcion)) between 1 and 800),
  condicion text check (condicion in ('nuevo', 'como-nuevo', 'buen-estado', 'detalles', 'reparar', 'no-corresponde')),
  precio bigint check (precio between 1 and 999999999999),
  moneda text check (moneda in ('ARS', 'USD')),
  negociable boolean not null default false,
  a_cambio text check (char_length(a_cambio) <= 80),
  zona text not null check (char_length(btrim(zona)) between 1 and 50),
  entregas text[] not null default '{}' check (entregas <@ '{retiro,barrio,encuentro}'::text[]),
  detalles jsonb not null default '{}' check (jsonb_typeof(detalles) = 'object' and pg_column_size(detalles) < 2000),
  foreign key (id, modulo) references public.publicaciones (id, modulo) on delete cascade,
  foreign key (modulo, categoria) references public.categorias (modulo, id) on update cascade,
  -- Los precios se comparan dentro de una moneda: nunca va uno sin la otra.
  check ((precio is null) = (moneda is null)),
  check (case tipo when 'vendo' then precio is not null when 'busco' then true else precio is null end),
  check (tipo <> 'intercambio' or a_cambio is not null)
);
create index clasificados_categoria on public.clasificados (modulo, categoria);

create table public.actividades (
  id uuid primary key,
  modulo public.modulo not null default 'actividades' check (modulo = 'actividades'),
  modalidad text not null check (modalidad in ('encuentro', 'organizada', 'interes')),
  categoria text not null,
  descripcion text not null check (char_length(btrim(descripcion)) between 1 and 800),
  organizador text not null check (char_length(btrim(organizador)) between 1 and 80),
  emprendimiento_id text references public.emprendimientos (id) on delete set null,
  fecha date,
  desde time,
  hasta time,
  frecuencia text check (frecuencia in ('diaria', 'semanal', 'quincenal', 'mensual', 'personalizada', 'a-definir')),
  dias smallint[] not null default '{}' check (dias <@ '{0,1,2,3,4,5,6}'::smallint[] and cardinality(dias) <= 7),
  fin date,
  suspendidas date[] not null default '{}' check (cardinality(suspendidas) <= 200),
  reprogramada boolean not null default false,
  zona text not null check (char_length(btrim(zona)) between 1 and 60),
  cupo integer check (cupo between 1 and 500),
  publico text not null check (publico in ('adultos', 'todos', 'infantil')),
  requisitos text not null default '' check (char_length(requisitos) <= 300),
  materiales text not null default '' check (char_length(materiales) <= 300),
  arancelada boolean not null default false,
  precio integer check (precio between 1 and 99999999),
  precio_por text check (precio_por in ('persona', 'clase', 'mes')),
  foreign key (id, modulo) references public.publicaciones (id, modulo) on delete cascade,
  foreign key (modulo, categoria) references public.categorias (modulo, id) on update cascade,
  check ((fecha is null) = (desde is null) and (fecha is null) = (hasta is null) and hasta > desde),
  check (modalidad = 'interes' or fecha is not null),
  check (modalidad <> 'interes' or (frecuencia is not null and cupo is null)),
  check (modalidad = 'organizada' or (not arancelada and emprendimiento_id is null)),
  check (arancelada = (precio is not null) and arancelada = (precio_por is not null)),
  check (coalesce(frecuencia = 'personalizada', false) = (dias <> '{}')),
  check (fin is null or (frecuencia is not null and (fecha is null or fin >= fecha)))
);
create index actividades_categoria on public.actividades (modulo, categoria);
create index actividades_emprendimiento on public.actividades (emprendimiento_id) where emprendimiento_id is not null;

-- El lugar exacto. Lo ven quien organiza y las personas confirmadas.
create table public.puntos_encuentro (
  actividad_id uuid primary key references public.actividades (id) on delete cascade,
  detalle text not null check (char_length(btrim(detalle)) between 3 and 200)
);

create table public.novedades_actividad (
  id bigint generated always as identity primary key,
  actividad_id uuid not null references public.actividades (id) on delete cascade,
  mensaje text not null check (char_length(btrim(mensaje)) between 1 and 200),
  creado_en timestamptz not null default now()
);
create index novedades_actividad_actividad on public.novedades_actividad (actividad_id, creado_en desc);

-- Los archivos están en Storage. La primera imagen (orden 0) es la principal.
create table public.imagenes (
  publicacion_id uuid not null references public.publicaciones (id) on delete cascade,
  orden smallint not null check (orden between 0 and 4),
  ruta text not null unique check (ruta ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'),
  primary key (publicacion_id, orden)
);

-- Pedidos de lugar, ofrecimientos, respuestas, inscripciones, lista de espera e
-- interesados: es lo mismo con distinto estado. Los lugares libres y los cupos
-- no se guardan: salen de acá, así nunca quedan desactualizados.
create table public.solicitudes (
  id uuid primary key default gen_random_uuid(),
  publicacion_id uuid not null references public.publicaciones (id) on delete cascade,
  autor_id uuid not null references public.perfiles (id) on delete cascade,
  cantidad smallint not null default 1 check (cantidad between 1 and 6),
  estado public.estado_solicitud not null default 'pendiente',
  adulto_responsable boolean not null default false,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create unique index solicitudes_una_activa on public.solicitudes (publicacion_id, autor_id)
  where estado in ('pendiente', 'aceptada', 'espera', 'interesada');
create index solicitudes_publicacion on public.solicitudes (publicacion_id, estado);
create index solicitudes_autor on public.solicitudes (autor_id, creado_en desc);

create table public.favoritos (
  usuario_id uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  publicacion_id uuid not null references public.publicaciones (id) on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (usuario_id, publicacion_id)
);
create index favoritos_publicacion on public.favoritos (publicacion_id);

create trigger configuracion_actualizacion before update on public.configuracion
  for each row execute function privado.marcar_actualizacion();
create trigger emprendimientos_actualizacion before update on public.emprendimientos
  for each row execute function privado.marcar_actualizacion();
create trigger publicaciones_actualizacion before update on public.publicaciones
  for each row execute function privado.marcar_actualizacion();
create trigger solicitudes_actualizacion before update on public.solicitudes
  for each row execute function privado.marcar_actualizacion();
