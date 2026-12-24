-- Funciones que usa la página para los módulos. Cada una comprueba quién la
-- llama. Las que tocan lugares o cupos bloquean primero la publicación: dos
-- pedidos simultáneos se atienden de a uno y no se pueden superar los lugares.

-- Lectura

-- Lo que puede ver quien pregunta. Los nombres de quienes responden los ve solo
-- quien publicó; cada persona ve además su propia solicitud. El resto ve
-- cantidades.
create function privado.ficha_publicacion(p public.publicaciones, yo uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'modulo', p.modulo,
    'titulo', p.titulo,
    'estado', p.estado,
    'publicada', (p.publicada_en at time zone 'America/Argentina/Salta')::date,
    'autor_id', p.autor_id,
    'nombre', privado.nombre_de(p.autor_id),
    'propia', p.autor_id is not distinct from yo,
    'archivada', p.archivada_en is not null,
    'oculta', p.oculta_en is not null,
    'guardado', exists (select 1 from public.favoritos f where f.publicacion_id = p.id and f.usuario_id = yo),
    'imagenes', coalesce((select jsonb_agg(i.ruta order by i.orden) from public.imagenes i where i.publicacion_id = p.id), '[]'),
    'cantidades', coalesce((select jsonb_object_agg(c.estado, c.total) from (
      select s.estado, sum(s.cantidad) as total from public.solicitudes s
      where s.publicacion_id = p.id and s.estado in ('pendiente', 'aceptada', 'espera', 'interesada') group by s.estado) c), '{}'),
    'solicitudes', coalesce((select jsonb_agg(jsonb_build_object(
        'id', s.id, 'autor_id', s.autor_id, 'nombre', privado.nombre_de(s.autor_id), 'cantidad', s.cantidad,
        'estado', s.estado, 'propia', s.autor_id = yo) order by s.creado_en)
      from public.solicitudes s where s.publicacion_id = p.id and yo in (p.autor_id, s.autor_id)), '[]')
  )
  || case when p.autor_id = yo or public.tiene_permiso('ocultar_publicaciones')
    then jsonb_build_object('motivo_oculta', p.motivo_oculta, 'cambios_pedidos', p.cambios_pedidos) else '{}' end
  || case p.modulo
    when 'viajes' then (select to_jsonb(v) from public.viajes v where v.id = p.id)
    when 'ayuda' then (select to_jsonb(a) from public.ayudas a where a.id = p.id)
    when 'clasificados' then (select to_jsonb(c) from public.clasificados c where c.id = p.id)
    when 'actividades' then (select to_jsonb(a) || jsonb_build_object(
        'novedades', coalesce((select jsonb_agg(jsonb_build_object(
            'fecha', (n.creado_en at time zone 'America/Argentina/Salta')::date, 'mensaje', n.mensaje) order by n.creado_en desc)
          from public.novedades_actividad n where n.actividad_id = p.id), '[]'),
        'punto_encuentro', case when p.autor_id = yo or exists (
            select 1 from public.solicitudes s where s.publicacion_id = p.id and s.autor_id = yo and s.estado in ('aceptada', 'interesada'))
          then (select e.detalle from public.puntos_encuentro e where e.actividad_id = p.id) end)
      from public.actividades a where a.id = p.id)
  end;
$$;
revoke execute on function privado.ficha_publicacion(public.publicaciones, uuid) from public, anon, authenticated;

-- Las que están a la vista, las propias y aquellas en las que participo, de a
-- 100 desde p_desde.
create function public.publicaciones_de(p_modulo public.modulo, p_id uuid default null, p_desde integer default 0) returns setof jsonb
language sql stable security definer set search_path = ''
as $$
  select privado.ficha_publicacion(p, (select auth.uid()))
  from public.publicaciones p
  where p.modulo = p_modulo
    and (p_id is null or p.id = p_id)
    and (
      p.autor_id = (select auth.uid())
      or exists (select 1 from public.solicitudes s where s.publicacion_id = p.id and s.autor_id = (select auth.uid()) and p.oculta_en is null)
      or (p_id is not null and (select public.tiene_permiso('ocultar_publicaciones')))
      or (
        p.oculta_en is null and p.archivada_en is null and p.estado <> 'pausado'
        and p.publicada_en > now() - interval '220 days'
        and privado.cuenta_activa(p.autor_id)
        and not exists (select 1 from public.bloqueos b where b.usuario_id = (select auth.uid()) and b.bloqueado_id = p.autor_id)
      )
    )
  order by p.publicada_en desc, p.id
  limit 100 offset greatest(p_desde, 0);
$$;

-- Todas las propias, de todos los módulos, también las archivadas.
create function public.mis_publicaciones() returns setof jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id, 'modulo', p.modulo, 'titulo', p.titulo, 'estado', p.estado, 'publicada', (p.publicada_en at time zone 'America/Argentina/Salta')::date,
    'archivada', p.archivada_en is not null, 'oculta', p.oculta_en is not null, 'motivo_oculta', p.motivo_oculta, 'cambios_pedidos', p.cambios_pedidos,
    'vigente', privado.recibe_solicitudes(p),
    'pendientes', (select count(*) from public.solicitudes s where s.publicacion_id = p.id and s.estado = 'pendiente'))
  from public.publicaciones p where p.autor_id = (select auth.uid()) order by p.creado_en desc;
$$;

-- Publicar y editar

create function privado.guardar_viaje(p_id uuid, d jsonb) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v public.viajes;
begin
  v := jsonb_populate_record(null::public.viajes, d - 'modulo');
  v.id := p_id;
  v.modulo := 'viajes';
  v.origen := btrim(v.origen);
  v.destino := btrim(v.destino);
  v.ida_vuelta := coalesce(v.ida_vuelta, false);
  v.observaciones := btrim(coalesce(v.observaciones, ''));
  v.dias := coalesce(v.dias, '{}');
  v.acepta_mandados := coalesce(v.acepta_mandados, false);
  perform privado.controlar_texto(t, true) from unnest(array[v.origen, v.destino, v.observaciones]) t;
  insert into public.viajes values (v.*)
  on conflict (id) do update set origen = excluded.origen, destino = excluded.destino, fecha = excluded.fecha, hora = excluded.hora,
    ida_vuelta = excluded.ida_vuelta, hora_regreso = excluded.hora_regreso, dias = excluded.dias, lugares = excluded.lugares, equipaje = excluded.equipaje,
    acepta_mandados = excluded.acepta_mandados, pasajeros = excluded.pasajeros, flexibilidad = excluded.flexibilidad, observaciones = excluded.observaciones;
  return v.origen || ' a ' || v.destino;
end;
$$;

create function privado.guardar_ayuda(p_id uuid, d jsonb) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  a public.ayudas;
  titulo text := btrim(coalesce(d ->> 'titulo', ''));
begin
  a := jsonb_populate_record(null::public.ayudas, d - 'modulo');
  a.id := p_id;
  a.modulo := 'ayuda';
  a.zona := btrim(a.zona);
  a.descripcion := btrim(a.descripcion);
  a.observaciones := btrim(coalesce(a.observaciones, ''));
  a.detalles := coalesce(a.detalles, '{}');
  perform privado.controlar_texto(t, true) from unnest(array[titulo, a.descripcion, a.zona, a.observaciones]) t;
  -- Las fechas de los detalles no son teléfonos.
  perform privado.controlar_texto(value, true) from jsonb_each_text(a.detalles) where value !~ '^\d{4}-\d{2}-\d{2}$';
  insert into public.ayudas values (a.*)
  on conflict (id) do update set tipo = excluded.tipo, categoria = excluded.categoria, descripcion = excluded.descripcion, fecha = excluded.fecha,
    zona = excluded.zona, observaciones = excluded.observaciones, detalles = excluded.detalles;
  return titulo;
end;
$$;

create function privado.guardar_clasificado(p_id uuid, d jsonb) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  c public.clasificados;
  titulo text := btrim(coalesce(d ->> 'titulo', ''));
  patentes boolean;
begin
  c := jsonb_populate_record(null::public.clasificados, d - 'modulo');
  c.id := p_id;
  c.modulo := 'clasificados';
  c.zona := btrim(c.zona);
  c.descripcion := btrim(c.descripcion);
  c.negociable := coalesce(c.negociable, false);
  c.entregas := coalesce(c.entregas, '{}');
  c.detalles := coalesce(c.detalles, '{}');
  -- Fuera de vehículos, una patente se confunde con un modelo de producto.
  patentes := c.categoria = 'vehiculos';
  perform privado.controlar_texto(t, false, patentes) from unnest(array[titulo, c.descripcion, c.zona, c.a_cambio]) t;
  perform privado.controlar_texto(value, false, patentes) from jsonb_each_text(c.detalles);
  perform privado.controlar_producto(titulo || ' . ' || c.descripcion);
  insert into public.clasificados values (c.*)
  on conflict (id) do update set tipo = excluded.tipo, categoria = excluded.categoria, descripcion = excluded.descripcion, condicion = excluded.condicion,
    precio = excluded.precio, moneda = excluded.moneda, negociable = excluded.negociable, a_cambio = excluded.a_cambio, zona = excluded.zona,
    entregas = excluded.entregas, detalles = excluded.detalles;
  return titulo;
end;
$$;

create function privado.guardar_actividad(p_id uuid, yo uuid, d jsonb) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  a public.actividades;
  antes public.actividades;
  titulo text := btrim(coalesce(d ->> 'titulo', ''));
begin
  select * into antes from public.actividades where id = p_id;
  a := jsonb_populate_record(null::public.actividades, d - 'modulo');
  a.id := p_id;
  a.modulo := 'actividades';
  a.zona := btrim(a.zona);
  a.descripcion := btrim(a.descripcion);
  a.organizador := btrim(a.organizador);
  a.dias := coalesce(a.dias, '{}');
  a.requisitos := btrim(coalesce(a.requisitos, ''));
  a.materiales := btrim(coalesce(a.materiales, ''));
  a.arancelada := coalesce(a.arancelada, false);
  a.suspendidas := '{}';
  a.reprogramada := false;
  if antes.id is not null then
    if antes.modalidad <> a.modalidad then
      raise exception 'La modalidad no se puede cambiar después de publicar.' using errcode = 'P0001';
    end if;
    if (antes.fecha, antes.desde, antes.hasta, antes.frecuencia, antes.dias, antes.fin) is distinct from (a.fecha, a.desde, a.hasta, a.frecuencia, a.dias, a.fin) then
      a.reprogramada := a.modalidad <> 'interes';
    else
      a.suspendidas := antes.suspendidas;
      a.reprogramada := antes.reprogramada;
    end if;
  end if;
  if a.emprendimiento_id is not null and a.emprendimiento_id is distinct from antes.emprendimiento_id
    and not exists (select 1 from public.emprendimiento_responsables r join public.emprendimientos e on e.id = r.emprendimiento_id
      where r.emprendimiento_id = a.emprendimiento_id and r.usuario_id = yo and e.estado = 'aprobado') then
    raise exception 'Solo el responsable de un emprendimiento aprobado puede vincularlo.' using errcode = 'P0001';
  end if;
  perform privado.controlar_texto(t) from unnest(array[titulo, a.descripcion, a.zona, a.organizador, a.requisitos, a.materiales]) t;
  perform privado.controlar_actividad(titulo || ' . ' || a.descripcion);
  insert into public.actividades values (a.*)
  on conflict (id) do update set categoria = excluded.categoria, descripcion = excluded.descripcion, organizador = excluded.organizador,
    emprendimiento_id = excluded.emprendimiento_id, fecha = excluded.fecha, desde = excluded.desde, hasta = excluded.hasta, frecuencia = excluded.frecuencia,
    dias = excluded.dias, fin = excluded.fin, suspendidas = excluded.suspendidas, reprogramada = excluded.reprogramada, zona = excluded.zona,
    cupo = excluded.cupo, publico = excluded.publico, requisitos = excluded.requisitos, materiales = excluded.materiales,
    arancelada = excluded.arancelada, precio = excluded.precio, precio_por = excluded.precio_por;
  return titulo;
end;
$$;

-- Reemplaza la lista de imágenes. Solo archivos ya subidos a la carpeta propia.
create function privado.guardar_imagenes(p_id uuid, yo uuid, rutas jsonb, maximo integer) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if jsonb_typeof(rutas) is distinct from 'array' then return; end if;
  if jsonb_array_length(rutas) > maximo then
    raise exception 'Hay más imágenes de las permitidas.' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from jsonb_array_elements_text(rutas) r(ruta)
    where split_part(r.ruta, '/', 1) <> yo::text
      or not exists (select 1 from storage.objects o where o.bucket_id = 'publicaciones' and o.name = r.ruta)
  ) then
    raise exception 'No encontramos una de las imágenes. Volvé a elegirla.' using errcode = 'P0001';
  end if;
  delete from public.imagenes where publicacion_id = p_id;
  insert into public.imagenes (publicacion_id, orden, ruta)
  select p_id, orden - 1, ruta from jsonb_array_elements_text(rutas) with ordinality r(ruta, orden);
end;
$$;

-- Límites de los clasificados: ni repetidos ni un comercio encubierto.
create function privado.controlar_repetidos(p public.publicaciones) returns void
language plpgsql security definer set search_path = ''
as $$
declare activas integer;
begin
  if not privado.recibe_solicitudes(p) then return; end if;
  if exists (
    select 1 from public.publicaciones otra join public.clasificados c on c.id = otra.id
    where otra.autor_id = p.autor_id and otra.id <> p.id and privado.normalizar(otra.titulo) = privado.normalizar(p.titulo)
      and c.tipo = (select tipo from public.clasificados where id = p.id) and privado.recibe_solicitudes(otra)
  ) then
    raise exception 'Ya tenés una publicación activa con este título. Podés editarla desde Mis clasificados.' using errcode = 'P0001';
  end if;
  select count(*) into activas from public.publicaciones otra
  where otra.autor_id = p.autor_id and otra.modulo = 'clasificados' and privado.recibe_solicitudes(otra);
  if activas > privado.limite('clasificados_activos') then
    raise exception 'Llegaste a % publicaciones activas. Si vendés en forma habitual, tu lugar es el directorio de emprendimientos.', privado.limite('clasificados_activos') using errcode = 'P0001';
  end if;
end;
$$;

-- Crea una publicación o, con p_id, edita una propia. Devuelve su id.
create function public.publicar(p_modulo public.modulo, p_datos jsonb, p_id uuid default null) returns uuid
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

-- Solo el precio de un clasificado.
create function public.cambiar_precio(p_id uuid, p_precio bigint, p_moneda text) returns void
language plpgsql security definer set search_path = ''
as $$
declare p public.publicaciones := privado.mi_publicacion(p_id);
begin
  update public.clasificados set precio = p_precio, moneda = p_moneda where id = p.id and tipo in ('vendo', 'busco');
  if not found then raise exception 'Esta publicación no lleva precio.' using errcode = 'P0001'; end if;
end;
$$;

-- Solicitudes

create function public.responder(p_publicacion uuid, p_cantidad integer default 1, p_adulto boolean default false) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := privado.exigir_cuenta();
  p public.publicaciones;
  v public.viajes;
  a public.actividades;
  libres integer;
  nuevo public.estado_solicitud := 'pendiente';
  nueva uuid;
begin
  select * into p from public.publicaciones where id = p_publicacion for update;
  if p.id is null or p.modulo = 'clasificados' or not privado.cuenta_activa(p.autor_id) or not privado.recibe_solicitudes(p) then
    raise exception 'Esta publicación ya no recibe solicitudes.' using errcode = 'P0001';
  end if;
  if p.autor_id = yo then raise exception 'Es tu propia publicación.' using errcode = 'P0001'; end if;
  if privado.hay_bloqueo(yo, p.autor_id) then raise exception 'No podés responder a esta publicación.' using errcode = 'P0001'; end if;
  if (select count(*) from public.solicitudes where autor_id = yo and creado_en > now() - interval '1 day') >= privado.limite('solicitudes_por_dia') then
    raise exception 'Hiciste muchas solicitudes hoy. Probá mañana.' using errcode = 'P0001';
  end if;

  libres := privado.lugares_libres(p);
  if p.modulo = 'viajes' then
    select * into v from public.viajes where id = p.id;
    if v.tipo = 'necesita' then p_cantidad := v.pasajeros; end if;
    if p_cantidad > libres then raise exception 'No quedan tantos lugares.' using errcode = 'P0001'; end if;
  elsif p.modulo = 'ayuda' then
    p_cantidad := 1;
    if libres = 0 then raise exception 'Ya están coordinando con otra persona.' using errcode = 'P0001'; end if;
  else
    select * into a from public.actividades where id = p.id;
    if a.publico <> 'adultos' and not p_adulto then
      raise exception 'Falta confirmar que sos el adulto responsable.' using errcode = 'P0001';
    end if;
    if a.modalidad = 'interes' then
      p_cantidad := 1;
      nuevo := 'interesada';
    elsif p_cantidad > libres or exists (select 1 from public.solicitudes where publicacion_id = p.id and estado = 'espera') then
      nuevo := 'espera';
    end if;
  end if;

  begin
    insert into public.solicitudes (publicacion_id, autor_id, cantidad, estado, adulto_responsable)
    values (p.id, yo, p_cantidad, nuevo, coalesce(p_adulto, false)) returning id into nueva;
  exception when unique_violation then
    raise exception 'Ya tenés una solicitud activa en esta publicación.' using errcode = 'P0001';
  end;
  perform privado.avisar(p.autor_id, case p.modulo when 'actividades' then 'inscripcion' else 'solicitud' end::public.tipo_notificacion,
    privado.nombre_de(yo) || case
      when nuevo = 'interesada' then ' tiene interés en "'
      when nuevo = 'espera' then ' se anotó en la lista de espera de "'
      when p.modulo = 'actividades' then ' quiere participar en "'
      when p.modulo = 'viajes' and v.tipo = 'ofrece' then ' pide lugar en "'
      when p.modulo = 'viajes' then ' te ofrece traslado para "'
      else ' respondió a "' end || p.titulo || '".',
    privado.enlace_publicacion(p));
  return nueva;
end;
$$;

-- Decide quien publicó: aceptada, rechazada o, en actividades, espera.
create function public.resolver_solicitud(p_solicitud uuid, p_estado public.estado_solicitud) returns void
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

-- La cancela quien la envió. Si estaba aceptada, el lugar se libera.
create function public.cancelar_solicitud(p_solicitud uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := auth.uid();
  p public.publicaciones;
  s public.solicitudes;
begin
  if yo is null then raise exception 'Hace falta ingresar.' using errcode = 'insufficient_privilege'; end if;
  select * into p from public.publicaciones where id = (select publicacion_id from public.solicitudes where id = p_solicitud and autor_id = yo) for update;
  select * into s from public.solicitudes where id = p_solicitud and autor_id = yo for update;
  if s.id is null or s.estado not in ('pendiente', 'aceptada', 'espera', 'interesada') then
    raise exception 'Esta solicitud ya está cerrada.' using errcode = 'P0001';
  end if;
  if p.estado in ('cancelado', 'finalizado', 'cancelada', 'finalizada', 'resuelto') then
    raise exception 'Esta publicación ya está cerrada.' using errcode = 'P0001';
  end if;
  update public.solicitudes set estado = 'cancelada' where id = s.id;
  perform privado.avisar(p.autor_id, 'cancelacion', privado.nombre_de(yo) || case s.estado when 'interesada' then ' dejó el grupo "' else ' canceló su solicitud en "' end || p.titulo || '".'
    || case when s.estado = 'aceptada' and exists (select 1 from public.solicitudes where publicacion_id = p.id and estado = 'espera')
      then ' Se liberó un lugar y hay gente en espera.' else '' end, privado.enlace_publicacion(p));
end;
$$;

-- Estados

create function public.cambiar_estado(p_id uuid, p_estado text) returns void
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
    -- Volver a activar una vencida o ya cerrada la renueva.
    if p_estado = 'activo' and (p.estado in ('vendido', 'resuelto') or p.publicada_en < now() - interval '30 days') then
      update public.publicaciones set publicada_en = now(), archivada_en = null where id = p.id;
    end if;
  elsif p_estado in ('buscando', 'formado', 'activo', 'inactivo') then
    posible := p.estado in ('buscando', 'formado', 'activo', 'inactivo');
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

create function public.archivar_publicacion(p_id uuid, p_archivar boolean) returns void
language plpgsql security definer set search_path = ''
as $$
declare p public.publicaciones := privado.mi_publicacion(p_id);
begin
  if p_archivar and privado.recibe_solicitudes(p) and exists (
    select 1 from public.solicitudes where publicacion_id = p.id and estado in ('pendiente', 'aceptada', 'espera')
  ) then
    raise exception 'Tiene solicitudes en curso. Primero cerrala o cancelala.' using errcode = 'P0001';
  end if;
  update public.publicaciones set archivada_en = case when p_archivar then now() end where id = p.id returning * into p;
  if not p_archivar and p.modulo = 'clasificados' then perform privado.controlar_repetidos(p); end if;
end;
$$;

-- La página borra después los archivos de las imágenes, que devuelve.
create function public.eliminar_publicacion(p_id uuid) returns setof text
language plpgsql security definer set search_path = ''
as $$
declare p public.publicaciones := privado.mi_publicacion(p_id);
begin
  if p.oculta_en is not null then
    raise exception 'Está en revisión por la moderación: no se puede eliminar por ahora.' using errcode = 'P0001';
  end if;
  return query select ruta from public.imagenes where publicacion_id = p.id;
  if privado.recibe_solicitudes(p) then
    perform privado.avisar(s.autor_id, 'cancelacion', 'Eliminaron "' || p.titulo || '".') from public.solicitudes s
    where s.publicacion_id = p.id and s.estado in ('pendiente', 'aceptada', 'espera', 'interesada');
  end if;
  delete from public.publicaciones where id = p.id;
end;
$$;

-- Actividades

create function privado.mi_actividad(p_id uuid) returns public.publicaciones
language plpgsql security definer set search_path = ''
as $$
declare p public.publicaciones := privado.mi_publicacion(p_id);
begin
  if p.modulo <> 'actividades' or p.estado in ('cancelada', 'finalizada') then
    raise exception 'Esta actividad ya está cerrada.' using errcode = 'P0001';
  end if;
  return p;
end;
$$;

create function public.comunicar_novedad(p_id uuid, p_mensaje text) returns void
language plpgsql security definer set search_path = ''
as $$
declare p public.publicaciones := privado.mi_actividad(p_id);
begin
  if (select count(*) from public.novedades_actividad where actividad_id = p.id and creado_en > now() - interval '1 day') >= 5 then
    raise exception 'Podés comunicar hasta cinco novedades por día.' using errcode = 'P0001';
  end if;
  perform privado.controlar_texto(p_mensaje);
  insert into public.novedades_actividad (actividad_id, mensaje) values (p.id, btrim(p_mensaje));
  perform privado.avisar_solicitantes(p, '{pendiente,aceptada,espera,interesada}', 'cambio', 'Novedad en "' || p.titulo || '": ' || btrim(p_mensaje));
end;
$$;

create function public.suspender_fecha(p_id uuid, p_fecha date) returns void
language plpgsql security definer set search_path = ''
as $$
declare p public.publicaciones := privado.mi_actividad(p_id);
begin
  update public.actividades set suspendidas = suspendidas || p_fecha
  where id = p.id and frecuencia is not null and p_fecha >= greatest(fecha, privado.ahora()::date) and not p_fecha = any (suspendidas);
  if not found then raise exception 'No se puede suspender esa fecha.' using errcode = 'P0001'; end if;
  perform privado.avisar_solicitantes(p, '{aceptada,interesada}', 'cancelacion', 'Se suspende "' || p.titulo || '" del ' || to_char(p_fecha, 'DD/MM') || '.');
end;
$$;

-- Vacío lo quita. Puede ser un domicilio: por eso no pasa el control de textos.
create function public.definir_punto_encuentro(p_id uuid, p_detalle text) returns void
language plpgsql security definer set search_path = ''
as $$
declare p public.publicaciones := privado.mi_actividad(p_id);
begin
  delete from public.puntos_encuentro where actividad_id = p.id;
  if btrim(coalesce(p_detalle, '')) = '' then return; end if;
  insert into public.puntos_encuentro (actividad_id, detalle) values (p.id, btrim(p_detalle));
  perform privado.avisar_solicitantes(p, '{aceptada,interesada}', 'cambio', 'Ya podés ver el punto de encuentro de "' || p.titulo || '".');
end;
$$;

-- Conversaciones

create function privado.agregar_mensaje(p_conversacion uuid, yo uuid, p_texto text) returns void
language plpgsql security definer set search_path = ''
as $$
declare otro uuid;
begin
  if (select count(*) from public.mensajes where autor_id = yo and creado_en > now() - interval '1 hour') >= privado.limite('mensajes_por_hora') then
    raise exception 'Enviaste muchos mensajes seguidos. Esperá un rato.' using errcode = 'P0001';
  end if;
  insert into public.mensajes (conversacion_id, autor_id, texto) values (p_conversacion, yo, btrim(p_texto));
  update public.conversaciones set ultimo_en = clock_timestamp() where id = p_conversacion;
  update public.participantes set leido_hasta = clock_timestamp() where conversacion_id = p_conversacion and usuario_id = yo;
  for otro in select usuario_id from public.participantes where conversacion_id = p_conversacion and usuario_id <> yo loop
    perform privado.avisar(otro, 'mensaje', privado.nombre_de(yo) || ' te escribió.', 'mensajes.html#conversacion/' || p_conversacion, true);
  end loop;
end;
$$;

-- Empieza o retoma la conversación sobre una publicación o un emprendimiento.
-- p_con: a quién le escribe quien publicó. Tiene que haber respondido.
create function public.iniciar_conversacion(p_texto text, p_publicacion uuid default null, p_emprendimiento text default null, p_con uuid default null) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := privado.exigir_cuenta();
  p public.publicaciones;
  e public.emprendimientos;
  interesado uuid := yo;
  destinatarios uuid[];
  c uuid;
begin
  if p_publicacion is not null then
    select * into p from public.publicaciones where id = p_publicacion;
    if p.id is null then raise exception 'No encontramos esta publicación.' using errcode = 'P0001'; end if;
    if p.autor_id = yo then
      interesado := p_con;
      destinatarios := array[p_con];
    else
      destinatarios := array[p.autor_id];
    end if;
    select id into c from public.conversaciones where publicacion_id = p.id and interesado_id = interesado;
    if c is null then
      -- En viajes y ayuda se escribe después de aceptar. Las consultas sobre
      -- clasificados y actividades son libres mientras estén a la vista.
      if p.autor_id = yo or p.modulo in ('viajes', 'ayuda') then
        if not exists (select 1 from public.solicitudes s where s.publicacion_id = p.id and s.autor_id = interesado
          and (s.estado = 'aceptada' or (p.modulo = 'actividades' and s.estado in ('pendiente', 'espera', 'interesada')))) then
          raise exception 'Van a poder escribirse cuando la solicitud esté aceptada.' using errcode = 'P0001';
        end if;
      elsif not privado.recibe_solicitudes(p) or not privado.cuenta_activa(p.autor_id) then
        raise exception 'Esta publicación ya no recibe consultas.' using errcode = 'P0001';
      end if;
    end if;
  elsif p_emprendimiento is not null then
    select * into e from public.emprendimientos where id = p_emprendimiento and estado = 'aprobado';
    select array_agg(usuario_id) into destinatarios from public.emprendimiento_responsables where emprendimiento_id = e.id;
    if destinatarios is null then raise exception 'Este emprendimiento todavía no recibe consultas por acá.' using errcode = 'P0001'; end if;
    if yo = any (destinatarios) then raise exception 'Es tu propio emprendimiento.' using errcode = 'P0001'; end if;
    select id into c from public.conversaciones where emprendimiento_id = e.id and interesado_id = yo;
  else
    raise exception 'Falta indicar sobre qué es la consulta.' using errcode = 'P0001';
  end if;

  if exists (select 1 from unnest(destinatarios) d where privado.hay_bloqueo(yo, d)) then
    raise exception 'No podés escribirle a esta persona.' using errcode = 'P0001';
  end if;
  if c is null then
    if (select count(*) from public.conversaciones where interesado_id = yo and creado_en > now() - interval '1 day') >= privado.limite('conversaciones_por_dia') then
      raise exception 'Empezaste muchas conversaciones hoy. Probá mañana.' using errcode = 'P0001';
    end if;
    insert into public.conversaciones (publicacion_id, emprendimiento_id, interesado_id, asunto)
    values (p.id, e.id, interesado, coalesce(p.titulo, e.nombre))
    on conflict do nothing returning id into c;
    if c is null then
      select id into c from public.conversaciones where interesado_id = interesado and (publicacion_id = p.id or emprendimiento_id = e.id);
    end if;
  end if;
  insert into public.participantes (conversacion_id, usuario_id)
  select c, u from unnest(destinatarios || yo || interesado) u on conflict do nothing;
  perform privado.agregar_mensaje(c, yo, p_texto);
  return c;
end;
$$;

create function public.enviar_mensaje(p_conversacion uuid, p_texto text) returns void
language plpgsql security definer set search_path = ''
as $$
declare yo uuid := privado.exigir_cuenta();
begin
  if not exists (select 1 from public.participantes where conversacion_id = p_conversacion and usuario_id = yo) then
    raise exception 'No encontramos esta conversación.' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from public.participantes where conversacion_id = p_conversacion and usuario_id <> yo) then
    raise exception 'La otra persona ya no tiene una cuenta.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.participantes where conversacion_id = p_conversacion and usuario_id <> yo and privado.hay_bloqueo(yo, usuario_id)) then
    raise exception 'No podés escribirle a esta persona.' using errcode = 'P0001';
  end if;
  perform privado.agregar_mensaje(p_conversacion, yo, p_texto);
end;
$$;

-- p_id: una sola. Quien consulta a un emprendimiento ve su nombre comercial.
create function public.mis_conversaciones(p_id uuid default null) returns setof jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id, 'asunto', c.asunto, 'ultimo_en', c.ultimo_en,
    'modulo', p.modulo, 'publicacion_id', c.publicacion_id, 'emprendimiento_id', c.emprendimiento_id,
    'con', case when e.id is not null and c.interesado_id = yo.id then e.nombre
      else coalesce((select string_agg(privado.nombre_de(o.usuario_id), ', ') from public.participantes o
        where o.conversacion_id = c.id and o.usuario_id <> yo.id and (e.id is null or o.usuario_id = c.interesado_id)), 'Cuenta eliminada') end,
    'personas', coalesce((select jsonb_agg(o.usuario_id) from public.participantes o where o.conversacion_id = c.id and o.usuario_id <> yo.id), '[]'),
    'bloqueada', exists (select 1 from public.participantes o join public.bloqueos b on b.bloqueado_id = o.usuario_id and b.usuario_id = yo.id where o.conversacion_id = c.id),
    'ultimo', (select left(m.texto, 90) from public.mensajes m where m.conversacion_id = c.id order by m.id desc limit 1),
    'pendientes', (select count(*) from public.mensajes m where m.conversacion_id = c.id and m.autor_id <> yo.id and m.creado_en > mio.leido_hasta))
  from (select auth.uid() as id) yo
  join public.participantes mio on mio.usuario_id = yo.id
  join public.conversaciones c on c.id = mio.conversacion_id
  left join public.publicaciones p on p.id = c.publicacion_id
  left join public.emprendimientos e on e.id = c.emprendimiento_id
  where p_id is null or c.id = p_id
  order by c.ultimo_en desc
  limit 200;
$$;

-- Los últimos 100, o los 100 anteriores a p_antes. Los deja como leídos.
create function public.mensajes_de(p_conversacion uuid, p_antes bigint default null) returns setof jsonb
language plpgsql security definer set search_path = ''
as $$
declare yo uuid := auth.uid();
begin
  update public.participantes set leido_hasta = clock_timestamp() where conversacion_id = p_conversacion and usuario_id = yo;
  if not found then raise exception 'No encontramos esta conversación.' using errcode = 'insufficient_privilege'; end if;
  update public.notificaciones set leida_en = now()
  where usuario_id = yo and leida_en is null and enlace = 'mensajes.html#conversacion/' || p_conversacion;
  return query
    select jsonb_build_object('id', m.id, 'texto', m.texto, 'propio', m.autor_id = yo, 'nombre', privado.nombre_de(m.autor_id), 'creado_en', m.creado_en)
    from (select * from public.mensajes where conversacion_id = p_conversacion and (p_antes is null or id < p_antes) order by id desc limit 100) m
    order by m.id;
end;
$$;

-- Los números de los indicadores del encabezado.
create function public.pendientes() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'notificaciones', (select count(*) from public.notificaciones where usuario_id = auth.uid() and leida_en is null and creado_en <= now()),
    'mensajes', (select count(*) from public.participantes mio where mio.usuario_id = auth.uid() and exists (
      select 1 from public.mensajes m where m.conversacion_id = mio.conversacion_id and m.autor_id <> auth.uid() and m.creado_en > mio.leido_hasta)));
$$;

-- Reportes

create function public.reportar(p_sobre text, p_motivo public.motivo_reporte, p_detalle text default '',
  p_publicacion uuid default null, p_emprendimiento text default null, p_conversacion uuid default null) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := privado.exigir_cuenta();
  r public.reportes;
begin
  if (select count(*) from public.reportes where autor_id = yo and creado_en > now() - interval '1 day') >= privado.limite('reportes_por_dia') then
    raise exception 'Enviaste muchos reportes hoy. Probá mañana.' using errcode = 'P0001';
  end if;
  if p_sobre in ('publicacion', 'persona') and p_publicacion is not null then
    select p.id, p.autor_id, left(p.titulo || E'\n' || coalesce(a.descripcion, c.descripcion, t.descripcion, v.observaciones, ''), 1500)
    into r.publicacion_id, r.reportado_id, r.copia
    from public.publicaciones p left join public.ayudas a on a.id = p.id left join public.clasificados c on c.id = p.id
      left join public.actividades t on t.id = p.id left join public.viajes v on v.id = p.id
    where p.id = p_publicacion and p.oculta_en is null;
  elsif p_sobre = 'emprendimiento' then
    select id, left(nombre || E'\n' || resumen || E'\n' || coalesce(descripcion, ''), 1500) into r.emprendimiento_id, r.copia
    from public.emprendimientos where id = p_emprendimiento and estado = 'aprobado';
  elsif p_sobre in ('conversacion', 'persona') and p_conversacion is not null then
    -- No se copia ningún mensaje: para leerlos hay que justificarlo.
    select c.id, o.usuario_id, c.asunto into r.conversacion_id, r.reportado_id, r.copia
    from public.conversaciones c join public.participantes mio on mio.conversacion_id = c.id and mio.usuario_id = yo
      left join public.participantes o on o.conversacion_id = c.id and o.usuario_id <> yo
    where c.id = p_conversacion limit 1;
  end if;
  if num_nonnulls(r.publicacion_id, r.emprendimiento_id, r.conversacion_id) = 0 then
    raise exception 'No encontramos lo que querés reportar.' using errcode = 'P0001';
  end if;
  if r.reportado_id = yo then raise exception 'No podés reportar lo tuyo.' using errcode = 'P0001'; end if;
  if exists (select 1 from public.reportes o where o.autor_id = yo and o.estado in ('pendiente', 'en_revision') and o.sobre = p_sobre
    and (o.publicacion_id, o.emprendimiento_id, o.conversacion_id) is not distinct from (r.publicacion_id, r.emprendimiento_id, r.conversacion_id)) then
    raise exception 'Ya lo reportaste. La administración lo está revisando.' using errcode = 'P0001';
  end if;
  insert into public.reportes (autor_id, sobre, publicacion_id, emprendimiento_id, conversacion_id, reportado_id, motivo, detalle, copia)
  values (yo, p_sobre, r.publicacion_id, r.emprendimiento_id, r.conversacion_id, r.reportado_id, p_motivo, btrim(coalesce(p_detalle, '')), r.copia);
  perform privado.avisar_moderacion('ver_reportes', 'Hay reportes nuevos para revisar.', 'admin.html#reportes');
end;
$$;

-- Emprendimientos

create function public.emprendimientos_publicos() returns setof jsonb
language sql stable security definer set search_path = ''
as $$
  select to_jsonb(e) - '{modulo,estado,motivo_estado,propuesta,creado_en,actualizado_en}'::text[]
    || jsonb_build_object('recibe_consultas', exists (select 1 from public.emprendimiento_responsables r where r.emprendimiento_id = e.id))
  from public.emprendimientos e where e.estado = 'aprobado' order by lower(e.nombre);
$$;

create function public.mis_emprendimientos() returns setof jsonb
language sql stable security definer set search_path = ''
as $$
  select to_jsonb(e) - '{modulo,creado_en}'::text[] || jsonb_build_object('responsable', i.responsable, 'contacto', i.contacto)
  from public.emprendimiento_responsables r join public.emprendimientos e on e.id = r.emprendimiento_id
    left join public.emprendimientos_internos i on i.emprendimiento_id = e.id
  where r.usuario_id = (select auth.uid()) order by e.nombre;
$$;

-- Los campos que puede cambiar un responsable. Lo demás se ignora.
create function privado.aplicar_ficha(p_id text, d jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (
    select 1 from jsonb_array_elements(coalesce(d -> 'contactos', '[]')) c
    where coalesce(c ->> 'tipo', '') not in ('whatsapp', 'telefono', 'correo', 'instagram') or char_length(coalesce(c ->> 'valor', '')) not between 3 and 80
  ) then
    raise exception 'Revisá los datos de contacto.' using errcode = 'P0001';
  end if;
  update public.emprendimientos set
    nombre = btrim(d ->> 'nombre'),
    categoria = d ->> 'categoria',
    resumen = btrim(d ->> 'resumen'),
    descripcion = nullif(btrim(d ->> 'descripcion'), ''),
    modalidad = nullif(btrim(d ->> 'modalidad'), ''),
    ofrece = coalesce((select array_agg(left(btrim(o), 80)) from jsonb_array_elements_text(d -> 'ofrece') o where btrim(o) <> ''), '{}'),
    horarios = nullif(btrim(d ->> 'horarios'), ''),
    zona = nullif(btrim(d ->> 'zona'), ''),
    web = nullif(btrim(d ->> 'web'), ''),
    contactos = coalesce((select jsonb_agg(jsonb_build_object('tipo', c ->> 'tipo', 'valor', btrim(c ->> 'valor'))) from jsonb_array_elements(d -> 'contactos') c), '[]'),
    portada = nullif(d ->> 'portada', '')
  where id = p_id;
end;
$$;

-- Pide sumar un emprendimiento o cambiar uno propio. Nada se publica sin que lo
-- apruebe la administración. Devuelve su id.
create function public.enviar_emprendimiento(p_datos jsonb, p_id text default null) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := privado.exigir_cuenta();
  e public.emprendimientos;
  base text;
  nuevo text;
  portada text := nullif(p_datos ->> 'portada', '');
begin
  if p_datos ->> 'autorizacion' is distinct from 'true' then
    raise exception 'Falta autorizar la publicación de los datos.' using errcode = 'P0001';
  end if;
  if p_id is not null then
    select x.* into e from public.emprendimientos x join public.emprendimiento_responsables r on r.emprendimiento_id = x.id and r.usuario_id = yo
    where x.id = p_id for update of x;
    if e.id is null then raise exception 'Solo su responsable puede hacer este cambio.' using errcode = 'insufficient_privilege'; end if;
    if e.estado = 'suspendido' then raise exception 'Está suspendido. Escribile a la administración.' using errcode = 'P0001'; end if;
  end if;
  if portada is not null and portada is distinct from e.portada
    and (split_part(portada, '/', 1) <> yo::text or not exists (select 1 from storage.objects where bucket_id = 'publicaciones' and name = portada)) then
    raise exception 'No encontramos la imagen. Volvé a elegirla.' using errcode = 'P0001';
  end if;

  if e.id is null then
    if (select count(*) from public.emprendimiento_responsables r join public.emprendimientos x on x.id = r.emprendimiento_id
        where r.usuario_id = yo and x.estado in ('pendiente', 'cambios_solicitados', 'rechazado')) >= privado.limite('emprendimientos_pendientes') then
      raise exception 'Ya tenés solicitudes sin resolver. Esperá la respuesta antes de enviar otra.' using errcode = 'P0001';
    end if;
    base := left(btrim(regexp_replace(privado.normalizar(p_datos ->> 'nombre'), '[^a-z0-9]+', '-', 'g'), '-'), 50);
    base := coalesce(nullif(btrim(base, '-'), ''), 'emprendimiento');
    if char_length(base) < 2 then base := 'emprendimiento'; end if;
    nuevo := base;
    if exists (select 1 from public.emprendimientos where id = nuevo) then nuevo := base || '-' || substr(gen_random_uuid()::text, 1, 6); end if;
    insert into public.emprendimientos (id, nombre, categoria, resumen)
    values (nuevo, btrim(p_datos ->> 'nombre'), p_datos ->> 'categoria', btrim(p_datos ->> 'resumen')) returning * into e;
    insert into public.emprendimiento_responsables (emprendimiento_id, usuario_id) values (e.id, yo);
    perform privado.aplicar_ficha(e.id, p_datos);
  elsif e.estado = 'aprobado' then
    -- Se prueba que los datos sean válidos y se deshace: queda la propuesta.
    begin
      perform privado.aplicar_ficha(e.id, p_datos);
      raise exception 'deshacer' using errcode = 'ZZ001';
    exception when sqlstate 'ZZ001' then null;
    end;
    update public.emprendimientos set propuesta = p_datos - '{responsable,contacto,autorizacion}'::text[] where id = e.id;
  else
    perform privado.aplicar_ficha(e.id, p_datos);
    update public.emprendimientos set estado = 'pendiente' where id = e.id;
  end if;
  insert into public.emprendimientos_internos (emprendimiento_id, responsable, contacto)
  values (e.id, btrim(p_datos ->> 'responsable'), btrim(p_datos ->> 'contacto'))
  on conflict (emprendimiento_id) do update set responsable = excluded.responsable, contacto = excluded.contacto, autorizado_en = now();
  perform privado.avisar_moderacion('revisar_emprendimientos', 'Hay emprendimientos para revisar.', 'admin.html#emprendimientos');
  return e.id;
end;
$$;

revoke execute on all functions in schema privado from public, anon, authenticated;
grant execute on function privado.texto_publico_valido(text) to authenticated;
grant execute on function privado.foto_visible(text) to anon, authenticated;
grant execute on function privado.cuenta_activa(uuid) to authenticated;
