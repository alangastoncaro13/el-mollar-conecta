-- Correcciones de seguridad de la auditoría del 24 de diciembre de 2026.
--
-- No borra ni cambia datos. Las funciones que se vuelven a escribir conservan sus
-- permisos de ejecución: solo cambia lo que dice cada comentario.

insert into public.configuracion (clave, valor, descripcion) values
  ('cambios_por_dia', 40, 'Ediciones y cambios que avisan a otras personas, por persona y por día'),
  ('fotos_de_perfil', 5, 'Archivos de foto de perfil guardados por persona');

-- Conversaciones de los emprendimientos
--
-- Las recibe quien es responsable hoy. Al dejar de serlo se pierde el acceso, y
-- quien se suma ve las que ya estaban. Va en la tabla para que valga siempre, sin
-- importar por dónde se haga el cambio.

create function privado.actualizar_participantes() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.participantes (conversacion_id, usuario_id)
    select c.id, new.usuario_id from public.conversaciones c where c.emprendimiento_id = new.emprendimiento_id
    on conflict do nothing;
    return null;
  end if;
  -- Las que empezó como cliente siguen siendo suyas.
  delete from public.participantes pa using public.conversaciones c
  where c.id = pa.conversacion_id and c.emprendimiento_id = old.emprendimiento_id
    and pa.usuario_id = old.usuario_id and c.interesado_id is distinct from old.usuario_id;
  delete from public.notificaciones n using public.conversaciones c
  where c.emprendimiento_id = old.emprendimiento_id and c.interesado_id is distinct from old.usuario_id
    and n.usuario_id = old.usuario_id and n.enlace = 'mensajes.html#conversacion/' || c.id;
  return null;
end;
$$;
create trigger emprendimiento_responsables_participantes after insert or delete on public.emprendimiento_responsables
  for each row execute function privado.actualizar_participantes();

-- Una consulta puede quedar un tiempo sin responsable.
create or replace function public.enviar_mensaje(p_conversacion uuid, p_texto text) returns void
language plpgsql security definer set search_path = ''
as $$
declare yo uuid := privado.exigir_cuenta();
begin
  if not exists (select 1 from public.participantes where conversacion_id = p_conversacion and usuario_id = yo) then
    raise exception 'No encontramos esta conversación.' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from public.participantes where conversacion_id = p_conversacion and usuario_id <> yo) then
    raise exception 'Del otro lado ya no hay nadie que reciba los mensajes.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.participantes where conversacion_id = p_conversacion and usuario_id <> yo and privado.hay_bloqueo(yo, usuario_id)) then
    raise exception 'No podés escribirle a esta persona.' using errcode = 'P0001';
  end if;
  perform privado.agregar_mensaje(p_conversacion, yo, p_texto);
end;
$$;

-- Términos vigentes
--
-- La página pide aceptarlos y ahora también lo exige la base. Frena lo que empieza
-- algo nuevo. No frena corregir, cancelar, reportar ni administrar.

create function privado.exigir_documentos() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is not null and exists (
    select 1 from unnest(enum_range(null::public.documento_legal)) d
    where not exists (select 1 from public.aceptaciones a
      where a.usuario_id = auth.uid() and a.documento = d and a.version = privado.version_vigente(d))
  ) then
    raise exception 'Cambiaron los términos. Aceptá la versión nueva en Mi perfil para continuar.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger publicaciones_documentos before insert on public.publicaciones
  for each row execute function privado.exigir_documentos();
create trigger solicitudes_documentos before insert on public.solicitudes
  for each row execute function privado.exigir_documentos();
create trigger mensajes_documentos before insert on public.mensajes
  for each row execute function privado.exigir_documentos();
create trigger emprendimientos_internos_documentos before insert on public.emprendimientos_internos
  for each row execute function privado.exigir_documentos();

-- Cambios repetidos
--
-- Cada cambio puede avisar a muchas personas. Se cuentan por día y un aviso igual
-- a otro sin leer no se repite: solo se actualiza su fecha.

create table privado.cambios (
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  creado_en timestamptz not null default now()
);
create index cambios_usuario on privado.cambios (usuario_id, creado_en);
alter table privado.cambios enable row level security;
revoke all on privado.cambios from public, anon, authenticated;

create function privado.contar_cambio(yo uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('cambios' || yo, 0));
  delete from privado.cambios where usuario_id = yo and creado_en < now() - interval '1 day';
  if (select count(*) from privado.cambios where usuario_id = yo) >= privado.limite('cambios_por_dia') then
    raise exception 'Hiciste muchos cambios hoy. Probá mañana.' using errcode = 'P0001';
  end if;
  insert into privado.cambios (usuario_id) values (yo);
end;
$$;

create or replace function privado.avisar(para uuid, tipo public.tipo_notificacion, mensaje text, enlace text default '', juntar boolean default false) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if para is null or para = auth.uid() then return; end if;
  if exists (select 1 from public.preferencias_notificaciones pn where pn.usuario_id = para and avisar.tipo = any (pn.silenciadas)) then return; end if;
  if juntar then
    update public.notificaciones n set creado_en = now()
    where n.usuario_id = para and n.leida_en is null and n.tipo = avisar.tipo and n.enlace = avisar.enlace;
    if found then return; end if;
  end if;
  update public.notificaciones n set creado_en = now()
  where n.usuario_id = para and n.leida_en is null and n.tipo = avisar.tipo and n.enlace = avisar.enlace and n.mensaje = left(avisar.mensaje, 300);
  if found then return; end if;
  insert into public.notificaciones (usuario_id, tipo, mensaje, enlace) values (para, avisar.tipo, left(avisar.mensaje, 300), avisar.enlace);
  -- Las viejas se borran solas, para cuidar el espacio.
  delete from public.notificaciones n where n.usuario_id = para and n.creado_en < now() - interval '120 days';
end;
$$;

-- Cuenta las ediciones.
create or replace function public.publicar(p_modulo public.modulo, p_datos jsonb, p_id uuid default null) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := privado.exigir_cuenta();
  p public.publicaciones;
  nuevo_titulo text;
  pidio uuid;
begin
  if p_modulo = 'emprendimientos' or jsonb_typeof(p_datos) is distinct from 'object' then
    raise exception 'Faltan datos.' using errcode = 'P0001';
  end if;
  if p_id is null then
    perform pg_advisory_xact_lock(hashtextextended('publicar' || yo, 0));
    if (select count(*) from public.publicaciones where autor_id = yo and creado_en > now() - interval '1 day') >= privado.limite('publicaciones_por_dia') then
      raise exception 'Llegaste al máximo de publicaciones por día. Probá mañana.' using errcode = 'P0001';
    end if;
    insert into public.publicaciones (modulo, autor_id, titulo, estado) values (p_modulo, yo, '-', case
      when p_modulo = 'clasificados' then 'activo'
      when p_modulo = 'actividades' and p_datos ->> 'modalidad' = 'interes' then 'buscando'
      when p_modulo = 'actividades' and p_datos ->> 'proximamente' = 'true' then 'proximamente'
      else 'abierta' end)
    returning * into p;
  else
    p := privado.mi_publicacion(p_id);
    perform privado.contar_cambio(yo);
    if p.modulo <> p_modulo then raise exception 'No encontramos esta publicación.' using errcode = 'P0001'; end if;
    if p.estado in ('cancelado', 'finalizado', 'cancelada', 'finalizada') or (p.modulo = 'ayuda' and p.estado = 'resuelto') then
      raise exception 'Esta publicación ya está cerrada.' using errcode = 'P0001';
    end if;
  end if;

  nuevo_titulo := case p_modulo
    when 'viajes' then privado.guardar_viaje(p.id, p_datos)
    when 'ayuda' then privado.guardar_ayuda(p.id, p_datos)
    when 'clasificados' then privado.guardar_clasificado(p.id, p_datos)
    when 'actividades' then privado.guardar_actividad(p.id, yo, p_datos)
  end;
  if p_modulo <> 'viajes' then
    perform privado.guardar_imagenes(p.id, yo, p_datos -> 'imagenes', case p_modulo when 'clasificados' then 5 else 1 end);
  end if;
  pidio := case when p.cambios_pedidos is not null then p.moderada_por end;
  update public.publicaciones set titulo = nuevo_titulo, cambios_pedidos = null where id = p.id returning * into p;

  if p_modulo in ('viajes', 'actividades') and privado.lugares_libres(p) = 0 then
    if p_modulo = 'viajes' and (select tipo = 'ofrece' and lugares < (select coalesce(sum(cantidad), 0) from public.solicitudes where publicacion_id = p.id and estado = 'aceptada') from public.viajes where id = p.id)
      or p_modulo = 'actividades' and (select cupo < (select coalesce(sum(cantidad), 0) from public.solicitudes where publicacion_id = p.id and estado = 'aceptada') from public.actividades where id = p.id) then
      raise exception 'Ya hay más personas confirmadas que esos lugares.' using errcode = 'P0001';
    end if;
  end if;
  if p_modulo = 'clasificados' then perform privado.controlar_repetidos(p); end if;
  if p_id is null then
    if p.estado <> 'proximamente' and not privado.recibe_solicitudes(p) then
      raise exception 'Esa fecha ya pasó.' using errcode = 'P0001';
    end if;
  else
    perform privado.avisar_solicitantes(p, '{pendiente,aceptada,espera,interesada}', 'cambio', 'Hay cambios en "' || p.titulo || '". Revisá si te siguen sirviendo.');
    perform privado.avisar(pidio, 'moderacion', 'Corrigieron "' || p.titulo || '", como pediste.', 'admin.html#publicaciones');
  end if;
  return p.id;
end;
$$;

-- Cuenta los cambios, y ya no se usa en los grupos de interés: ahí se suma
-- cualquiera sin que nadie lo apruebe, y el punto puede ser una casa. Quien
-- organiza lo pasa por mensaje privado a quien decida.
create or replace function public.definir_punto_encuentro(p_id uuid, p_detalle text) returns void
language plpgsql security definer set search_path = ''
as $$
declare p public.publicaciones := privado.mi_actividad(p_id);
begin
  if btrim(coalesce(p_detalle, '')) <> '' and (select modalidad = 'interes' from public.actividades where id = p.id) then
    raise exception 'En los grupos, pasá el punto de encuentro por mensaje privado.' using errcode = 'P0001';
  end if;
  perform privado.contar_cambio(p.autor_id);
  delete from public.puntos_encuentro where actividad_id = p.id;
  if btrim(coalesce(p_detalle, '')) = '' then return; end if;
  insert into public.puntos_encuentro (actividad_id, detalle) values (p.id, btrim(p_detalle));
  perform privado.avisar_solicitantes(p, '{aceptada,interesada}', 'cambio', 'Ya podés ver el punto de encuentro de "' || p.titulo || '".');
end;
$$;

-- Cuenta los pasos de un grupo, que se pueden repetir. Volver a activar un
-- clasificado lo renueva solo si ya había vencido: antes servía para dejarlo
-- siempre primero.
create or replace function public.cambiar_estado(p_id uuid, p_estado text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  p public.publicaciones := privado.mi_publicacion(p_id);
  ahora timestamp := privado.ahora();
  posible boolean := false;
  cierra boolean := p_estado in ('cancelado', 'cancelada', 'finalizado', 'finalizada', 'resuelto') and p.modulo <> 'clasificados';
  cancela boolean := p_estado in ('cancelado', 'cancelada');
begin
  if p.modulo = 'viajes' then
    posible := p.estado = 'abierta' and p_estado in ('cancelado', 'finalizado');
    if posible and p_estado = 'finalizado' and (select fecha + hora > ahora from public.viajes where id = p.id) then
      raise exception 'Se puede finalizar después del horario de salida. Si no se hace, cancelalo.' using errcode = 'P0001';
    end if;
  elsif p.modulo = 'ayuda' then
    posible := p.estado = 'abierta' and p_estado in ('cancelado', 'resuelto');
  elsif p.modulo = 'clasificados' then
    posible := p_estado in ('activo', 'reservado', 'pausado')
      or p_estado = (select case tipo when 'vendo' then 'vendido' else 'resuelto' end from public.clasificados where id = p.id);
    if p_estado = 'activo' and (p.estado in ('vendido', 'resuelto') or p.publicada_en < now() - interval '30 days') then
      update public.publicaciones set archivada_en = null,
        publicada_en = case when publicada_en < now() - interval '30 days' then now() else publicada_en end where id = p.id;
    end if;
  elsif p_estado in ('buscando', 'formado', 'activo', 'inactivo') then
    posible := p.estado in ('buscando', 'formado', 'activo', 'inactivo');
    perform privado.contar_cambio(p.autor_id);
  else
    posible := (p.estado = 'proximamente' and p_estado = 'abierta')
      or (p.estado in ('proximamente', 'abierta') and p_estado in ('cancelada', 'finalizada'));
  end if;
  if not coalesce(posible, false) then raise exception 'Ese cambio no es posible.' using errcode = 'P0001'; end if;

  update public.publicaciones set estado = p_estado where id = p.id returning * into p;
  if p.modulo = 'clasificados' and p_estado = 'activo' then perform privado.controlar_repetidos(p); end if;

  if cierra then
    perform privado.avisar_solicitantes(p, case when cancela then '{pendiente,espera,aceptada}' else '{pendiente,espera}' end::public.estado_solicitud[],
      'cancelacion', case when cancela then 'Se canceló "' else 'Se cerró "' end || p.titulo || '".');
    update public.solicitudes set estado = 'cancelada'
    where publicacion_id = p.id and (estado in ('pendiente', 'espera') or (cancela and estado = 'aceptada'));
    if not cancela then
      perform privado.avisar_solicitantes(p, '{aceptada}', 'cambio', '"' || p.titulo || '" se marcó como ' || p_estado || '. ¡Gracias por participar!');
    end if;
  elsif p.modulo = 'actividades' then
    perform privado.avisar_solicitantes(p, '{interesada,pendiente,aceptada}', 'cambio', '"' || p.titulo || '" cambió de estado.');
  end if;
end;
$$;

-- No confirma a una cuenta suspendida ni en algo que ya venció.
create or replace function public.resolver_solicitud(p_solicitud uuid, p_estado public.estado_solicitud) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  p public.publicaciones;
  s public.solicitudes;
begin
  p := privado.mi_publicacion((select publicacion_id from public.solicitudes where id = p_solicitud));
  select * into s from public.solicitudes where id = p_solicitud for update;
  if s.estado not in ('pendiente', 'espera') then raise exception 'Esta solicitud ya cambió.' using errcode = 'P0001'; end if;
  if p.estado not in ('abierta', 'proximamente') then raise exception 'Esta publicación ya está cerrada.' using errcode = 'P0001'; end if;
  if p_estado = 'aceptada' then
    if p.oculta_en is not null then raise exception 'Esta publicación está oculta por la moderación.' using errcode = 'P0001'; end if;
    if not privado.recibe_solicitudes(p) then raise exception 'Ya venció: no se puede confirmar a nadie más.' using errcode = 'P0001'; end if;
    if not privado.cuenta_activa(s.autor_id) then raise exception 'La cuenta de esta persona está suspendida.' using errcode = 'P0001'; end if;
    if s.cantidad > privado.lugares_libres(p) then raise exception 'No quedan lugares suficientes para aceptarla.' using errcode = 'P0001'; end if;
  elsif not (p_estado = 'rechazada' or (p_estado = 'espera' and s.estado = 'pendiente' and p.modulo = 'actividades')) then
    raise exception 'Ese cambio no es posible.' using errcode = 'P0001';
  end if;
  update public.solicitudes set estado = p_estado where id = s.id;
  perform privado.avisar(s.autor_id, case p.modulo when 'actividades' then 'inscripcion' else 'respuesta' end::public.tipo_notificacion,
    case p_estado
      when 'aceptada' then case p.modulo when 'actividades' then 'Confirmaron tu lugar en "' else 'Aceptaron tu solicitud en "' end
      when 'espera' then 'Quedaste en la lista de espera de "'
      else 'No aceptaron tu solicitud en "' end || p.titulo || '".',
    privado.enlace_publicacion(p));

  -- Quien necesita un traslado elige a un solo conductor.
  if p_estado = 'aceptada' and p.modulo = 'viajes' and (select tipo = 'necesita' from public.viajes where id = p.id) then
    perform privado.avisar_solicitantes(p, '{pendiente}', 'respuesta', 'Ya resolvieron el traslado "' || p.titulo || '" con otra persona.');
    update public.solicitudes set estado = 'rechazada' where publicacion_id = p.id and estado = 'pendiente';
  end if;
end;
$$;

-- Moderación sin conflictos de interés
--
-- Nadie decide sobre lo propio. La excepción es quien administra sin otra persona
-- en ese rol: si no, nadie podría hacerlo. Todo queda en el registro.

create function privado.exigir_sin_interes(yo uuid, tiene_interes boolean) returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if tiene_interes is not true then return; end if;
  if public.es_administrador() and not exists (
    select 1 from public.roles_usuario r where r.rol = 'administrador' and r.usuario_id <> yo and privado.cuenta_activa(r.usuario_id)
  ) then
    return;
  end if;
  raise exception 'Es algo tuyo: lo tiene que revisar otra persona.' using errcode = 'insufficient_privilege';
end;
$$;

create function privado.es_responsable(yo uuid, p_emprendimiento text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.emprendimiento_responsables where emprendimiento_id = p_emprendimiento and usuario_id = yo);
$$;

-- true si el reporte es sobre esa persona o sobre un emprendimiento suyo.
create function privado.reporte_sobre(yo uuid, r public.reportes) returns boolean
language sql stable security definer set search_path = ''
as $$
  select r.reportado_id is not distinct from yo or privado.es_responsable(yo, r.emprendimiento_id)
    or exists (select 1 from public.conversaciones c where c.id = r.conversacion_id and privado.es_responsable(yo, c.emprendimiento_id));
$$;

create or replace function public.moderar_publicacion(p_id uuid, p_accion text, p_motivo text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := privado.exigir_permiso('ocultar_publicaciones');
  motivo_limpio text := privado.exigir_motivo(p_motivo);
  p public.publicaciones;
begin
  select * into p from public.publicaciones where id = p_id for update;
  if p.id is null then raise exception 'No encontramos esta publicación.' using errcode = 'P0001'; end if;
  perform privado.exigir_sin_interes(yo, p.autor_id = yo);
  -- Lo de la administración y lo de otros moderadores, solo la administración.
  if p.autor_id <> yo then perform privado.exigir_alcance(yo, p.autor_id); end if;
  if p_accion = 'ocultar' then
    update public.publicaciones set oculta_en = now(), motivo_oculta = motivo_limpio, moderada_por = yo where id = p.id;
    perform privado.avisar(p.autor_id, 'moderacion', 'Ocultamos "' || p.titulo || '". Motivo: ' || motivo_limpio, 'publicaciones.html');
  elsif p_accion = 'restaurar' then
    update public.publicaciones set oculta_en = null, motivo_oculta = null, cambios_pedidos = null, moderada_por = yo where id = p.id;
    perform privado.avisar(p.autor_id, 'moderacion', 'Volvimos a mostrar "' || p.titulo || '".', privado.enlace_publicacion(p));
  elsif p_accion = 'pedir_cambios' then
    update public.publicaciones set cambios_pedidos = motivo_limpio, moderada_por = yo where id = p.id;
    perform privado.avisar(p.autor_id, 'moderacion', 'Te pedimos cambios en "' || p.titulo || '": ' || motivo_limpio, 'publicaciones.html');
  else
    raise exception 'Ese cambio no es posible.' using errcode = 'P0001';
  end if;
  perform privado.registrar(p_accion || '_publicacion', motivo_limpio, p.autor_id, p.modulo || ': ' || p.titulo);
end;
$$;

create or replace function public.revisar_emprendimiento(p_id text, p_decision text, p_motivo text default '') returns void
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := privado.exigir_permiso('revisar_emprendimientos');
  e public.emprendimientos;
  motivo_limpio text;
  mensaje text;
begin
  select * into e from public.emprendimientos where id = p_id for update;
  if e.id is null then raise exception 'No encontramos este emprendimiento.' using errcode = 'P0001'; end if;
  perform privado.exigir_sin_interes(yo, privado.es_responsable(yo, e.id));
  if p_decision not in ('aprobar', 'reactivar') then motivo_limpio := privado.exigir_motivo(p_motivo); end if;

  if p_decision = 'aprobar' and (e.estado = 'pendiente' or (e.estado = 'aprobado' and e.propuesta is not null)) then
    if e.propuesta is not null then perform privado.aplicar_ficha(e.id, e.propuesta); end if;
    update public.emprendimientos set estado = 'aprobado', motivo_estado = null, propuesta = null where id = e.id;
    mensaje := case e.estado when 'aprobado' then 'Aprobamos los cambios de "' else 'Aprobamos "' end || e.nombre || '". Ya está en el directorio.';
  elsif p_decision in ('pedir_cambios', 'rechazar') and e.estado = 'aprobado' and e.propuesta is not null then
    -- La ficha publicada no cambia: se descarta la propuesta y se explica por qué.
    update public.emprendimientos set propuesta = null, motivo_estado = motivo_limpio where id = e.id;
    mensaje := 'No aplicamos los cambios de "' || e.nombre || '". Motivo: ' || motivo_limpio;
  elsif p_decision in ('pedir_cambios', 'rechazar') and e.estado in ('pendiente', 'cambios_solicitados') then
    update public.emprendimientos set estado = case p_decision when 'rechazar' then 'rechazado' else 'cambios_solicitados' end::public.estado_emprendimiento, motivo_estado = motivo_limpio where id = e.id;
    mensaje := case p_decision when 'rechazar' then 'No aprobamos "' else 'Te pedimos cambios en "' end || e.nombre || '". Motivo: ' || motivo_limpio;
  elsif p_decision = 'suspender' and e.estado = 'aprobado' then
    update public.emprendimientos set estado = 'suspendido', motivo_estado = motivo_limpio where id = e.id;
    mensaje := 'Suspendimos "' || e.nombre || '" del directorio. Motivo: ' || motivo_limpio;
  elsif p_decision = 'reactivar' and e.estado in ('suspendido', 'rechazado') then
    update public.emprendimientos set estado = 'aprobado', motivo_estado = null where id = e.id;
    mensaje := '"' || e.nombre || '" vuelve a estar en el directorio.';
  else
    raise exception 'Ese cambio no es posible en su estado actual.' using errcode = 'P0001';
  end if;
  perform privado.registrar(p_decision || '_emprendimiento', motivo_limpio, null, e.nombre);
  perform privado.avisar(r.usuario_id, 'emprendimiento', mensaje, 'publicar-emprendimiento.html?id=' || e.id)
  from public.emprendimiento_responsables r where r.emprendimiento_id = e.id;
end;
$$;

create or replace function public.editar_ficha(p_id text, p_datos jsonb, p_motivo text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := privado.exigir_permiso('revisar_emprendimientos');
  motivo_limpio text := privado.exigir_motivo(p_motivo);
  e public.emprendimientos;
begin
  select * into e from public.emprendimientos where id = p_id for update;
  if e.id is null then raise exception 'No encontramos este emprendimiento.' using errcode = 'P0001'; end if;
  perform privado.exigir_sin_interes(yo, privado.es_responsable(yo, e.id));
  if nullif(p_datos ->> 'portada', '') is not null and p_datos ->> 'portada' is distinct from e.portada then
    raise exception 'La imagen la cambia su responsable.' using errcode = 'P0001';
  end if;
  perform privado.aplicar_ficha(e.id, p_datos);
  update public.emprendimientos set lema = nullif(btrim(p_datos ->> 'lema'), ''), proxima_apertura = coalesce((p_datos ->> 'proxima_apertura')::boolean, false)
  where id = e.id;
  perform privado.registrar('editar_emprendimiento', motivo_limpio, null, e.nombre);
  perform privado.avisar(r.usuario_id, 'emprendimiento', 'La administración corrigió la ficha de "' || e.nombre || '". Motivo: ' || motivo_limpio, 'emprendimiento.html?id=' || e.id)
  from public.emprendimiento_responsables r where r.emprendimiento_id = e.id;
end;
$$;

-- Quien modera no ve los reportes sobre lo suyo: dicen quién los envió.
create or replace function public.admin_reportes(p_cerrados boolean default false) returns setof jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform privado.exigir_permiso('ver_reportes');
  return query
    select jsonb_build_object('id', r.id, 'sobre', r.sobre, 'motivo', r.motivo, 'detalle', r.detalle, 'copia', r.copia, 'estado', r.estado,
      'resolucion', r.resolucion, 'atendido_por', privado.nombre_de(r.atendido_por), 'creado_en', r.creado_en,
      'publicacion_id', r.publicacion_id, 'modulo', p.modulo, 'oculta', p.oculta_en is not null, 'emprendimiento_id', r.emprendimiento_id,
      'conversacion', r.conversacion_id is not null, 'reportado_id', r.reportado_id, 'reportado', privado.nombre_de(r.reportado_id),
      'autor', privado.nombre_de(r.autor_id))
    from public.reportes r left join public.publicaciones p on p.id = r.publicacion_id
    where (r.estado in ('resuelto', 'desestimado')) = p_cerrados
      and (public.es_administrador() or not privado.reporte_sobre(auth.uid(), r))
    order by case when p_cerrados then -r.id else r.id end limit 100;
end;
$$;

create or replace function public.atender_reporte(p_id bigint, p_estado public.estado_reporte, p_resolucion text default null) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := privado.exigir_permiso('ver_reportes');
  r public.reportes;
  motivo_limpio text;
begin
  select * into r from public.reportes where id = p_id for update;
  if r.id is null or p_estado = 'pendiente' then raise exception 'Ese cambio no es posible.' using errcode = 'P0001'; end if;
  if r.reportado_id = yo then raise exception 'No podés atender un reporte sobre vos.' using errcode = 'P0001'; end if;
  perform privado.exigir_sin_interes(yo, r.autor_id = yo or privado.reporte_sobre(yo, r));
  if r.estado in ('resuelto', 'desestimado') then raise exception 'Este reporte ya está cerrado.' using errcode = 'P0001'; end if;
  if p_estado in ('resuelto', 'desestimado') then motivo_limpio := privado.exigir_motivo(p_resolucion); end if;
  update public.reportes set estado = p_estado, resolucion = motivo_limpio, atendido_por = yo, atendido_en = now() where id = r.id;
  perform privado.registrar('reporte_' || p_estado, motivo_limpio, r.reportado_id, 'Reporte ' || r.id || ': ' || split_part(r.copia, E'\n', 1));
  if motivo_limpio is not null then
    perform privado.avisar(r.autor_id, 'moderacion', 'Revisamos tu reporte. Gracias por cuidar el espacio.');
  end if;
end;
$$;

-- Fotos de perfil
--
-- La página guarda una y borra la anterior. El margen cubre los cambios seguidos.

create function privado.puede_subir_foto(ruta text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select ruta ~ ('^' || auth.uid()::text || '/[0-9a-f-]{36}\.(webp|jpg)$')
    and privado.cuenta_activa(auth.uid())
    and (select count(*) from storage.objects o where o.bucket_id = 'avatares' and split_part(o.name, '/', 1) = auth.uid()::text)
      < privado.limite('fotos_de_perfil');
$$;
alter policy "Cada persona sube sus fotos" on storage.objects
  with check (bucket_id = 'avatares' and privado.puede_subir_foto(name));

-- Comunicados: se lee todo menos qué cuenta los publicó.
revoke select on public.comunicados from anon, authenticated;
grant select (id, comunidad_id, tipo, titulo, cuerpo, publica_en, vence_en, retirado_en, creado_en) on public.comunicados to anon, authenticated;

-- Las funciones nuevas arrancan cerradas. Solo la de las fotos la usa una política.
revoke execute on function privado.actualizar_participantes(), privado.exigir_documentos(), privado.contar_cambio(uuid),
  privado.exigir_sin_interes(uuid, boolean), privado.es_responsable(uuid, text), privado.reporte_sobre(uuid, public.reportes),
  privado.puede_subir_foto(text) from public, anon, authenticated;
grant execute on function privado.puede_subir_foto(text) to authenticated;
