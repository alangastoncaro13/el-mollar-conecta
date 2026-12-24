-- Panel de administración y moderación. Cada función exige el permiso que
-- corresponde y toda medida queda en registro_moderacion con su motivo.

create function public.admin_resumen() returns jsonb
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
      'reportes_pendientes', (select count(*) from public.reportes where estado in ('pendiente', 'en_revision'))
    ));
end;
$$;

-- Usuarios

-- Sin correos, teléfonos ni apellidos: no hacen falta para administrar.
create function public.admin_usuarios(p_buscar text default '', p_desde integer default 0) returns setof jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform privado.exigir_permiso('suspender_cuentas');
  return query
    select jsonb_build_object(
      'id', p.id, 'nombre', p.nombre_visible || ' ' || p.inicial_apellido || '.', 'zona', p.zona, 'creado_en', p.creado_en,
      'correo_confirmado', u.email_confirmed_at is not null, 'verificada', p.residencia_verificada_en is not null,
      'rol', r.rol, 'permisos', r.permisos,
      'suspension', (select jsonb_build_object('motivo', s.motivo, 'hasta', s.hasta) from public.suspensiones s where s.usuario_id = p.id and (s.hasta is null or s.hasta > now())),
      'reportes', (select count(*) from public.reportes x where x.reportado_id = p.id))
    from public.perfiles p join auth.users u on u.id = p.id join public.roles_usuario r on r.usuario_id = p.id
    where privado.normalizar(p.nombre_visible) like '%' || replace(replace(privado.normalizar(p_buscar), '%', ''), '_', '') || '%'
    order by p.creado_en desc limit 50 offset greatest(p_desde, 0);
end;
$$;

create function public.admin_antecedentes(p_usuario uuid) returns setof jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform privado.exigir_permiso('suspender_cuentas');
  return query
    select jsonb_build_object('accion', m.accion, 'motivo', m.motivo, 'objetivo', m.objetivo, 'actor', privado.nombre_de(m.actor_id), 'creado_en', m.creado_en)
    from public.registro_moderacion m where m.usuario_id = p_usuario order by m.creado_en desc limit 100;
end;
$$;

-- Un moderador no puede tomar medidas sobre la administración ni sobre otros
-- moderadores, y nadie sobre su propia cuenta.
create function privado.exigir_alcance(yo uuid, usuario uuid) returns void
language plpgsql stable security definer set search_path = ''
as $$
declare su_rol public.rol_usuario;
begin
  select rol into su_rol from public.roles_usuario where usuario_id = usuario;
  if su_rol is null then raise exception 'No existe esa cuenta.' using errcode = 'P0001'; end if;
  if usuario = yo then raise exception 'No podés tomar medidas sobre tu propia cuenta.' using errcode = 'P0001'; end if;
  if su_rol <> 'usuario' and not public.es_administrador() then
    raise exception 'Solo la administración puede tomar medidas sobre esa cuenta.' using errcode = 'insufficient_privilege';
  end if;
end;
$$;

create function public.suspender_cuenta(p_usuario uuid, p_motivo text, p_dias integer default null) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := privado.exigir_permiso('suspender_cuentas');
  motivo_limpio text := privado.exigir_motivo(p_motivo);
begin
  perform privado.exigir_alcance(yo, p_usuario);
  if p_dias not between 1 and 365 then raise exception 'La suspensión puede durar de 1 a 365 días, o no tener fecha.' using errcode = 'P0001'; end if;
  insert into public.suspensiones (usuario_id, motivo, hasta, suspendida_por) values (p_usuario, motivo_limpio, now() + make_interval(days => p_dias), yo)
  on conflict (usuario_id) do update set motivo = excluded.motivo, desde = now(), hasta = excluded.hasta, suspendida_por = excluded.suspendida_por;
  perform privado.registrar('suspender_cuenta', motivo_limpio, p_usuario, coalesce(p_dias || ' días', 'Sin fecha de fin'));
  perform privado.avisar(p_usuario, 'moderacion', 'Suspendimos tu cuenta' || coalesce(' por ' || p_dias || ' días', '') || '. Motivo: ' || motivo_limpio, 'perfil.html');
end;
$$;

create function public.reactivar_cuenta(p_usuario uuid, p_motivo text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := privado.exigir_permiso('suspender_cuentas');
  motivo_limpio text := privado.exigir_motivo(p_motivo);
begin
  perform privado.exigir_alcance(yo, p_usuario);
  delete from public.suspensiones where usuario_id = p_usuario;
  if not found then raise exception 'Esa cuenta no está suspendida.' using errcode = 'P0001'; end if;
  perform privado.registrar('reactivar_cuenta', motivo_limpio, p_usuario);
  perform privado.avisar(p_usuario, 'moderacion', 'Reactivamos tu cuenta.', 'perfil.html');
end;
$$;

-- p_motivo dice cómo se comprobó. No hay que copiar ahí datos de documentos.
create function public.verificar_residencia(p_usuario uuid, p_verificada boolean, p_motivo text) returns void
language plpgsql security definer set search_path = ''
as $$
declare motivo_limpio text;
begin
  perform privado.exigir_administracion();
  motivo_limpio := privado.exigir_motivo(p_motivo);
  update public.perfiles set residencia_verificada_en = case when p_verificada then now() end where id = p_usuario;
  if not found then raise exception 'No existe esa cuenta.' using errcode = 'P0001'; end if;
  perform privado.registrar(case when p_verificada then 'verificar_residencia' else 'quitar_verificacion' end, motivo_limpio, p_usuario);
  perform privado.avisar(p_usuario, 'moderacion', case when p_verificada then 'La administración verificó que vivís en el barrio.' else 'La administración quitó la verificación de tu residencia.' end, 'perfil.html');
end;
$$;

-- Los cambios de rol quedan registrados, sin importar por dónde se hagan.
create function privado.registrar_rol() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (old.rol, old.permisos) is distinct from (new.rol, new.permisos) then
    perform privado.registrar('asignar_rol', '', new.usuario_id, old.rol || ' → ' || new.rol || case when new.permisos <> '{}' then ': ' || array_to_string(new.permisos, ', ') else '' end);
  end if;
  return null;
end;
$$;
create trigger roles_usuario_registro after update on public.roles_usuario
  for each row execute function privado.registrar_rol();

-- Una administración suspendida no asigna roles.
create or replace function public.es_administrador() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.roles_usuario
    where usuario_id = (select auth.uid()) and rol = 'administrador'
  ) and privado.cuenta_activa((select auth.uid()));
$$;

create or replace function public.tiene_permiso(permiso public.permiso_moderacion) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.roles_usuario
    where usuario_id = (select auth.uid())
      and (rol = 'administrador' or (rol = 'moderador' and tiene_permiso.permiso = any (permisos)))
  ) and privado.cuenta_activa((select auth.uid()));
$$;

-- Publicaciones

create function public.admin_publicaciones(p_ocultas boolean default false) returns setof jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform privado.exigir_permiso('ocultar_publicaciones');
  return query
    select jsonb_build_object('id', p.id, 'modulo', p.modulo, 'titulo', p.titulo, 'nombre', privado.nombre_de(p.autor_id), 'autor_id', p.autor_id,
      'creado_en', p.creado_en, 'oculta', p.oculta_en is not null, 'motivo_oculta', p.motivo_oculta, 'cambios_pedidos', p.cambios_pedidos,
      'reportes', (select count(*) from public.reportes r where r.publicacion_id = p.id))
    from public.publicaciones p
    where not p_ocultas or p.oculta_en is not null or p.cambios_pedidos is not null
    order by p.creado_en desc limit 100;
end;
$$;

-- p_accion: "ocultar", "restaurar" o "pedir_cambios".
create function public.moderar_publicacion(p_id uuid, p_accion text, p_motivo text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := privado.exigir_permiso('ocultar_publicaciones');
  motivo_limpio text := privado.exigir_motivo(p_motivo);
  p public.publicaciones;
begin
  select * into p from public.publicaciones where id = p_id for update;
  if p.id is null then raise exception 'No encontramos esta publicación.' using errcode = 'P0001'; end if;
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

-- Reportes

create function public.admin_reportes(p_cerrados boolean default false) returns setof jsonb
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
    order by case when p_cerrados then -r.id else r.id end limit 100;
end;
$$;

create function public.atender_reporte(p_id bigint, p_estado public.estado_reporte, p_resolucion text default null) returns void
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
  if r.estado in ('resuelto', 'desestimado') then raise exception 'Este reporte ya está cerrado.' using errcode = 'P0001'; end if;
  if p_estado in ('resuelto', 'desestimado') then motivo_limpio := privado.exigir_motivo(p_resolucion); end if;
  update public.reportes set estado = p_estado, resolucion = motivo_limpio, atendido_por = yo, atendido_en = now() where id = r.id;
  perform privado.registrar('reporte_' || p_estado, motivo_limpio, r.reportado_id, 'Reporte ' || r.id || ': ' || split_part(r.copia, E'\n', 1));
  if motivo_limpio is not null then
    perform privado.avisar(r.autor_id, 'moderacion', 'Revisamos tu reporte. Gracias por cuidar el espacio.');
  end if;
end;
$$;

-- La única forma de leer mensajes ajenos: con un reporte abierto sobre esa
-- conversación, una justificación escrita y registro de quién lo hizo. Muestra
-- hasta 50 mensajes anteriores al reporte, nada posterior.
create function public.revisar_conversacion(p_reporte bigint, p_justificacion text) returns setof jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := privado.exigir_permiso('ver_reportes');
  motivo_limpio text := privado.exigir_motivo(p_justificacion);
  r public.reportes;
begin
  select * into r from public.reportes where id = p_reporte;
  if r.conversacion_id is null or r.estado not in ('pendiente', 'en_revision') then
    raise exception 'Solo se puede revisar una conversación reportada, mientras el reporte está abierto.' using errcode = 'insufficient_privilege';
  end if;
  if r.reportado_id = yo or r.autor_id = yo then
    raise exception 'Este reporte lo tiene que revisar otra persona.' using errcode = 'insufficient_privilege';
  end if;
  perform privado.registrar('revisar_conversacion', motivo_limpio, r.reportado_id, 'Reporte ' || r.id);
  return query
    select jsonb_build_object('nombre', privado.nombre_de(m.autor_id), 'reportado', m.autor_id = r.reportado_id, 'texto', m.texto, 'creado_en', m.creado_en)
    from (select * from public.mensajes where conversacion_id = r.conversacion_id and creado_en <= r.creado_en order by id desc limit 50) m
    order by m.id;
end;
$$;

-- Emprendimientos

create function public.admin_emprendimientos() returns setof jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform privado.exigir_permiso('revisar_emprendimientos');
  return query
    select to_jsonb(e) - 'modulo' || jsonb_build_object('responsable', i.responsable, 'contacto', i.contacto,
      'cuentas', coalesce((select jsonb_agg(jsonb_build_object('id', r.usuario_id, 'nombre', privado.nombre_de(r.usuario_id)))
        from public.emprendimiento_responsables r where r.emprendimiento_id = e.id), '[]'))
    from public.emprendimientos e left join public.emprendimientos_internos i on i.emprendimiento_id = e.id
    order by (e.estado = 'pendiente' or e.propuesta is not null) desc, lower(e.nombre);
end;
$$;

-- p_decision: "aprobar", "pedir_cambios", "rechazar", "suspender" o "reactivar".
create function public.revisar_emprendimiento(p_id text, p_decision text, p_motivo text default '') returns void
language plpgsql security definer set search_path = ''
as $$
declare
  e public.emprendimientos;
  motivo_limpio text;
  mensaje text;
begin
  perform privado.exigir_permiso('revisar_emprendimientos');
  select * into e from public.emprendimientos where id = p_id for update;
  if e.id is null then raise exception 'No encontramos este emprendimiento.' using errcode = 'P0001'; end if;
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

-- Corrige una ficha desde la administración, con las mismas reglas para todas.
create function public.editar_ficha(p_id text, p_datos jsonb, p_motivo text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  motivo_limpio text := privado.exigir_motivo(p_motivo);
  e public.emprendimientos;
begin
  perform privado.exigir_permiso('revisar_emprendimientos');
  select * into e from public.emprendimientos where id = p_id for update;
  if e.id is null then raise exception 'No encontramos este emprendimiento.' using errcode = 'P0001'; end if;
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

create function public.asignar_responsable(p_emprendimiento text, p_usuario uuid, p_asignar boolean default true) returns void
language plpgsql security definer set search_path = ''
as $$
declare e_nombre text;
begin
  perform privado.exigir_administracion();
  select nombre into e_nombre from public.emprendimientos where id = p_emprendimiento;
  if e_nombre is null or not exists (select 1 from public.perfiles where id = p_usuario) then
    raise exception 'No encontramos esa cuenta o ese emprendimiento.' using errcode = 'P0001';
  end if;
  if p_asignar then
    insert into public.emprendimiento_responsables (emprendimiento_id, usuario_id) values (p_emprendimiento, p_usuario) on conflict do nothing;
    perform privado.avisar(p_usuario, 'emprendimiento', 'Ahora administrás la ficha de "' || e_nombre || '".', 'perfil.html#emprendimientos');
  else
    delete from public.emprendimiento_responsables where emprendimiento_id = p_emprendimiento and usuario_id = p_usuario;
  end if;
  perform privado.registrar(case when p_asignar then 'asignar_responsable' else 'quitar_responsable' end, '', p_usuario, e_nombre);
end;
$$;

-- Categorías del directorio. Las de los otros módulos tienen campos propios en
-- el código y se cambian ahí. No se borran: se desactivan.
create function public.guardar_categoria(p_id text, p_nombre text, p_icono text, p_color text, p_activa boolean default true) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform privado.exigir_permiso('revisar_emprendimientos');
  insert into public.categorias (modulo, id, nombre, icono, color, activa) values ('emprendimientos', p_id, btrim(p_nombre), p_icono, p_color, p_activa)
  on conflict (modulo, id) do update set nombre = excluded.nombre, icono = excluded.icono, color = excluded.color, activa = excluded.activa;
  perform privado.registrar('guardar_categoria', '', null, p_nombre);
end;
$$;

-- Comunicados, configuración y registro

-- p_publica y p_vence son días completos en hora de Salta. La notificación de uno
-- programado se guarda con esa fecha y aparece recién entonces.
create function public.publicar_comunicado(p_tipo text, p_titulo text, p_cuerpo text, p_publica date, p_vence date) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := privado.exigir_administracion();
  desde timestamptz := greatest(now(), p_publica::timestamp at time zone 'America/Argentina/Salta');
  hasta timestamptz := (p_vence + 1)::timestamp at time zone 'America/Argentina/Salta';
  nuevo bigint;
begin
  if p_publica is null or p_vence is null or hasta <= desde or p_vence > p_publica + 365 then
    raise exception 'Revisá las fechas: el vencimiento va después de la publicación y hasta un año más tarde.' using errcode = 'P0001';
  end if;
  insert into public.comunicados (tipo, titulo, cuerpo, autor_id, publica_en, vence_en) values (p_tipo, btrim(p_titulo), btrim(p_cuerpo), yo, desde, hasta)
  returning id into nuevo;
  insert into public.notificaciones (usuario_id, tipo, mensaje, enlace, creado_en)
  select p.id, 'comunicado', 'Comunicado: ' || btrim(p_titulo), 'notificaciones.html#comunicado-' || nuevo, desde
  from public.perfiles p
  where p.id <> yo and not exists (select 1 from public.preferencias_notificaciones pn where pn.usuario_id = p.id and 'comunicado' = any (pn.silenciadas));
  perform privado.registrar('publicar_comunicado', '', null, p_titulo || ' (' || p_publica || ' a ' || p_vence || ')');
end;
$$;

create function public.retirar_comunicado(p_id bigint, p_motivo text) returns void
language plpgsql security definer set search_path = ''
as $$
declare que text;
begin
  perform privado.exigir_administracion();
  update public.comunicados set retirado_en = now() where id = p_id and retirado_en is null returning titulo into que;
  if que is null then raise exception 'Ese comunicado ya no está publicado.' using errcode = 'P0001'; end if;
  delete from public.notificaciones where tipo = 'comunicado' and enlace = 'notificaciones.html#comunicado-' || p_id;
  perform privado.registrar('retirar_comunicado', privado.exigir_motivo(p_motivo), null, que);
end;
$$;

-- También los programados, vencidos y retirados.
create function public.admin_comunicados() returns setof public.comunicados
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform privado.exigir_administracion();
  return query select * from public.comunicados order by id desc limit 100;
end;
$$;

create function public.admin_configuracion() returns setof public.configuracion
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform privado.exigir_administracion();
  return query select * from public.configuracion order by clave;
end;
$$;

create function public.guardar_configuracion(p_clave text, p_valor integer) returns void
language plpgsql security definer set search_path = ''
as $$
declare antes integer;
begin
  perform privado.exigir_administracion();
  select valor into antes from public.configuracion where clave = p_clave for update;
  if antes is null then raise exception 'No existe ese límite.' using errcode = 'P0001'; end if;
  update public.configuracion set valor = p_valor where clave = p_clave;
  perform privado.registrar('guardar_configuracion', '', null, p_clave || ': ' || antes || ' → ' || p_valor);
end;
$$;

create function public.admin_registro(p_antes bigint default null) returns setof jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform privado.exigir_administracion();
  return query
    select jsonb_build_object('id', m.id, 'accion', m.accion, 'motivo', m.motivo, 'objetivo', m.objetivo, 'actor', privado.nombre_de(m.actor_id),
      'usuario', privado.nombre_de(m.usuario_id), 'creado_en', m.creado_en)
    from public.registro_moderacion m where p_antes is null or m.id < p_antes order by m.id desc limit 100;
end;
$$;
