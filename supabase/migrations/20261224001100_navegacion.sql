-- Explorar y buscar, Mi actividad, quitar a un participante y listados más livianos.
--
-- No borra ni cambia datos.

-- Las palabras que describen a una publicación, sin acentos, para buscar en ella.
create function privado.texto_buscable(p public.publicaciones) returns text
language sql stable security definer set search_path = ''
as $$
  select privado.normalizar(concat_ws(' ', p.titulo, c.nombre, case p.modulo
    when 'viajes' then (select concat_ws(' ', 'viaje traslado auto', case v.tipo when 'ofrece' then 'ofrece lugar' else 'necesita' end, v.observaciones)
      from public.viajes v where v.id = p.id)
    when 'ayuda' then (select concat_ws(' ', 'ayuda vecinal', a.tipo, a.descripcion, a.zona, a.observaciones,
        (select string_agg(value, ' ') from jsonb_each_text(a.detalles))) from public.ayudas a where a.id = p.id)
    when 'clasificados' then (select concat_ws(' ', 'clasificado', k.tipo, k.descripcion, k.zona, k.a_cambio,
        (select string_agg(value, ' ') from jsonb_each_text(k.detalles))) from public.clasificados k where k.id = p.id)
    when 'actividades' then (select concat_ws(' ', 'actividad', t.descripcion, t.zona, t.organizador, t.requisitos, t.materiales)
      from public.actividades t where t.id = p.id)
  end))
  from (select 1) uno left join public.categorias c on c.modulo = p.modulo and c.id = case p.modulo
    when 'ayuda' then (select a.categoria from public.ayudas a where a.id = p.id)
    when 'clasificados' then (select k.categoria from public.clasificados k where k.id = p.id)
    when 'actividades' then (select t.categoria from public.actividades t where t.id = p.id)
  end;
$$;

-- Publicaciones vigentes de todos los módulos, o de uno, de a 20. Trae solo lo
-- que muestra una tarjeta. Devuelve hasta 21: la última avisa que hay más.
-- Las palabras se buscan sin acentos ni plural, y tienen que estar todas.
create function public.explorar(p_busqueda text default '', p_modulo public.modulo default null, p_desde integer default 0) returns setof jsonb
language sql stable security definer set search_path = ''
as $$
  with palabras as (
    select coalesce(array_agg(case when char_length(palabra) > 4 then regexp_replace(palabra, '(es|s)$', '') else palabra end), '{}') as lista
    from (select palabra from regexp_split_to_table(privado.normalizar(left(p_busqueda, 80)), '\s+') palabra where palabra <> '' limit 8) partes
  ), elegidas as (
    select p.* from public.publicaciones p
    where (p_modulo is null or p.modulo = p_modulo)
      and p.oculta_en is null and p.archivada_en is null and p.publicada_en > now() - interval '220 days'
      and (privado.recibe_solicitudes(p) or p.estado = 'proximamente')
      and privado.cuenta_activa(p.autor_id)
      and not exists (select 1 from public.bloqueos b where b.usuario_id = (select auth.uid()) and b.bloqueado_id = p.autor_id)
      and ((select cardinality(lista) from palabras) = 0
        or (select bool_and(strpos(t.contenido, palabra) > 0) from (select privado.texto_buscable(p) as contenido) t, palabras, unnest(palabras.lista) palabra))
    order by p.publicada_en desc, p.id
    limit 21 offset greatest(p_desde, 0)
  )
  select jsonb_build_object(
    'id', p.id, 'modulo', p.modulo, 'titulo', p.titulo, 'propia', p.autor_id is not distinct from (select auth.uid()),
    'publicada', (p.publicada_en at time zone 'America/Argentina/Salta')::date,
    'foto', (select i.ruta from public.imagenes i where i.publicacion_id = p.id order by i.orden limit 1))
  || case p.modulo
    when 'viajes' then (select jsonb_build_object('tipo', v.tipo, 'fecha', v.fecha, 'hora', v.hora, 'dias', v.dias) from public.viajes v where v.id = p.id)
    when 'ayuda' then (select jsonb_build_object('tipo', a.tipo, 'categoria', a.categoria, 'resumen', left(a.descripcion, 140), 'zona', a.zona) from public.ayudas a where a.id = p.id)
    when 'clasificados' then (select jsonb_build_object('tipo', k.tipo, 'categoria', k.categoria, 'precio', k.precio, 'moneda', k.moneda, 'zona', k.zona) from public.clasificados k where k.id = p.id)
    when 'actividades' then (select jsonb_build_object('tipo', t.modalidad, 'categoria', t.categoria, 'resumen', left(t.descripcion, 140), 'zona', t.zona,
        'fecha', case when t.frecuencia is null then t.fecha end, 'hora', case when t.frecuencia is null then t.desde end) from public.actividades t where t.id = p.id)
  end
  from elegidas p order by p.publicada_en desc, p.id;
$$;

-- Mis solicitudes y las que recibí, de la más reciente a la más vieja.
create function public.mis_movimientos() returns setof jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'solicitud', s.id, 'recibida', p.autor_id = yo.id, 'con', privado.nombre_de(case when p.autor_id = yo.id then s.autor_id else p.autor_id end),
    'estado', s.estado, 'cantidad', s.cantidad, 'cambio', s.actualizado_en,
    'publicacion', p.id, 'modulo', p.modulo, 'titulo', p.titulo, 'vigente', privado.recibe_solicitudes(p))
  from (select auth.uid() as id) yo
  join public.solicitudes s on true
  join public.publicaciones p on p.id = s.publicacion_id
  where (s.autor_id = yo.id and p.oculta_en is null) or p.autor_id = yo.id
  order by s.actualizado_en desc
  limit 100;
$$;

-- Suma las solicitudes que esperan una respuesta.
create or replace function public.pendientes() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'notificaciones', (select count(*) from public.notificaciones where usuario_id = auth.uid() and leida_en is null and creado_en <= now()),
    'mensajes', (select count(*) from public.participantes mio where mio.usuario_id = auth.uid() and exists (
      select 1 from public.mensajes m where m.conversacion_id = mio.conversacion_id and m.autor_id <> auth.uid() and m.creado_en > mio.leido_hasta)),
    'actividad', (select count(*) from public.publicaciones p join public.solicitudes s on s.publicacion_id = p.id and s.estado = 'pendiente'
      where p.autor_id = auth.uid() and privado.recibe_solicitudes(p)));
$$;

-- Quien publicó retira a alguien que ya había aceptado, o que se sumó a un grupo.
create function public.quitar_participante(p_solicitud uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  p public.publicaciones := privado.mi_publicacion((select publicacion_id from public.solicitudes where id = p_solicitud));
  s public.solicitudes;
begin
  select * into s from public.solicitudes where id = p_solicitud for update;
  if s.estado not in ('aceptada', 'interesada') then raise exception 'Esta solicitud ya cambió.' using errcode = 'P0001'; end if;
  if p.estado in ('cancelado', 'finalizado', 'resuelto', 'cancelada', 'finalizada') then
    raise exception 'Esta publicación ya está cerrada.' using errcode = 'P0001';
  end if;
  perform privado.contar_cambio(p.autor_id);
  update public.solicitudes set estado = 'rechazada' where id = s.id;
  perform privado.avisar(s.autor_id, 'cancelacion', 'Ya no participás en "' || p.titulo || '": lo decidió quien publicó.', privado.enlace_publicacion(p));
end;
$$;

-- Los listados ya no traen lo vencido de otras personas, que la página descartaba.
-- Ayuda conserva un mes lo resuelto y lo cancelado, porque se puede filtrar.
create or replace function public.publicaciones_de(p_modulo public.modulo, p_id uuid default null, p_desde integer default 0) returns setof jsonb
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
        and (p_id is not null or p.modulo = 'actividades' or privado.recibe_solicitudes(p)
          or (p.modulo = 'ayuda' and p.actualizado_en > now() - interval '30 days'))
        and privado.cuenta_activa(p.autor_id)
        and not exists (select 1 from public.bloqueos b where b.usuario_id = (select auth.uid()) and b.bloqueado_id = p.autor_id)
      )
    )
  order by p.publicada_en desc, p.id
  limit 100 offset greatest(p_desde, 0);
$$;

revoke execute on function privado.texto_buscable(public.publicaciones) from public, anon, authenticated;
revoke execute on function public.explorar(text, public.modulo, integer), public.mis_movimientos(), public.quitar_participante(uuid) from public, anon, authenticated;
grant execute on function public.explorar(text, public.modulo, integer) to anon, authenticated;
grant execute on function public.mis_movimientos(), public.quitar_participante(uuid) to authenticated;
