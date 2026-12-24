-- Reglas que usan las funciones públicas. El esquema "privado" no se publica en
-- la API: nada de esto se puede llamar desde la página.

create function privado.ahora() returns timestamp
language sql stable set search_path = ''
as $$ select now() at time zone 'America/Argentina/Salta' $$;

create function privado.limite(p_clave text) returns integer
language sql stable security definer set search_path = ''
as $$ select valor from public.configuracion where clave = p_clave $$;

-- Una suspensión con fecha termina sola.
create function privado.cuenta_activa(cuenta uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.perfiles where id = cuenta)
    and not exists (select 1 from public.suspensiones where usuario_id = cuenta and (hasta is null or hasta > now()));
$$;

-- Primera línea de toda función que cambia algo.
create function privado.exigir_cuenta() returns uuid
language plpgsql stable security definer set search_path = ''
as $$
declare yo uuid := auth.uid();
begin
  if yo is null then
    raise exception 'Hace falta ingresar.' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from public.perfiles where id = yo) then
    raise exception 'Completá tu registro en Mi perfil para continuar.' using errcode = 'insufficient_privilege';
  end if;
  if not privado.cuenta_activa(yo) then
    raise exception 'Tu cuenta está suspendida. Podés mirar, pero no publicar ni escribir.' using errcode = 'insufficient_privilege';
  end if;
  return yo;
end;
$$;

create function privado.exigir_permiso(p public.permiso_moderacion) returns uuid
language plpgsql stable security definer set search_path = ''
as $$
declare yo uuid := privado.exigir_cuenta();
begin
  if not public.tiene_permiso(p) then
    raise exception 'No tenés permiso para hacer esto.' using errcode = 'insufficient_privilege';
  end if;
  return yo;
end;
$$;

create function privado.exigir_administracion() returns uuid
language plpgsql stable security definer set search_path = ''
as $$
declare yo uuid := privado.exigir_cuenta();
begin
  if not public.es_administrador() then
    raise exception 'Solo la administración puede hacer esto.' using errcode = 'insufficient_privilege';
  end if;
  return yo;
end;
$$;

-- Exige que se explique una medida, y devuelve el texto limpio.
create function privado.exigir_motivo(motivo text) returns text
language plpgsql immutable set search_path = ''
as $$
begin
  if char_length(btrim(coalesce(motivo, ''))) not between 5 and 500 then
    raise exception 'Escribí el motivo, de 5 a 500 caracteres.' using errcode = 'P0001';
  end if;
  return btrim(motivo);
end;
$$;

create function privado.hay_bloqueo(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.bloqueos
    where (usuario_id = a and bloqueado_id = b) or (usuario_id = b and bloqueado_id = a)
  );
$$;

-- Nombre visible, con la inicial si la persona lo permite.
create function privado.nombre_de(cuenta uuid) returns text
language sql stable security definer set search_path = ''
as $$
  select p.nombre_visible || case when pr.mostrar_inicial then ' ' || p.inicial_apellido || '.' else '' end
  from public.perfiles p join public.preferencias_privacidad pr on pr.usuario_id = p.id
  where p.id = cuenta;
$$;

create function privado.normalizar(valor text) returns text
language sql immutable set search_path = ''
as $$ select lower(translate(coalesce(valor, ''), 'áéíóúüÁÉÍÓÚÜñÑ', 'aeiouuAEIOUUnN')) $$;

-- Las mismas señales que controla la página (js/comunidad.js). Acá no se pueden
-- saltear. Son un primer filtro: no reemplazan a la moderación.
create function privado.controlar_texto(valor text, sin_precios boolean default false, con_patentes boolean default true) returns void
language plpgsql immutable set search_path = ''
as $$
declare sin_medidas text;
begin
  if coalesce(valor, '') = '' then return; end if;
  if valor ~ '\S+@\S+\.\S+' then
    raise exception 'No escribas correos: quedarían a la vista de todos.' using errcode = 'P0001';
  end if;
  if valor ~ '(\d[\s.()-]*){7,}' then
    raise exception 'No escribas teléfonos ni documentos: quedarían a la vista de todos.' using errcode = 'P0001';
  end if;
  if con_patentes and (valor ~* '\m([a-z]{2}\d{3}[a-z]{2}|[a-z]{3}\d{3})\M' or valor ~ '\m([A-Z]{2}[ -]\d{3}[ -][A-Z]{2}|[A-Z]{3}[ -]\d{3})\M') then
    raise exception 'No escribas patentes: quedarían a la vista de todos.' using errcode = 'P0001';
  end if;
  sin_medidas := regexp_replace(valor, '\ma las? \d{1,2}([:.]\d{2})?', '', 'gi');
  sin_medidas := regexp_replace(sin_medidas, '\mlote de ([^\s\d]+\s+)?\d+', '', 'gi');
  sin_medidas := regexp_replace(sin_medidas, '\d+([.,]\d+)?\s?(m2|m²|metros|mts?|cm)(?![a-z])', '', 'gi');
  if sin_medidas ~* '\m(calle|avenida|av|pasaje|manzana|mza|mz|lote)\M\.?\s+([^\s\d,;]+\s+){0,3}\d' then
    raise exception 'No escribas domicilios exactos: alcanza con la localidad o la zona.' using errcode = 'P0001';
  end if;
  if sin_precios and valor ~* '\$\s?\d|\d\s?pesos\M' then
    raise exception 'No pongas precios ni tarifas: es colaboración entre vecinos.' using errcode = 'P0001';
  end if;
end;
$$;

create function privado.controlar_producto(valor text) returns void
language plpgsql immutable set search_path = ''
as $$
declare
  t text := privado.normalizar(valor);
  que text;
begin
  if t ~ '\m(armas? de fuego|revolver(es)?|escopetas?|carabinas?|municion(es)?|explosivos?)\M'
    or t ~ '\mpistolas?\M(?! (de|para) (calor|pintar|pintura|silicona|encolar|agua|riego|juguete|soldar|engrasar))' then
    que := 'armas o municiones';
  elsif t ~ '\m(medicamentos?|antibioticos?|psicofarmacos?|ansioliticos?|clonazepam|alprazolam|tramadol|misoprostol)\M' then
    que := 'medicamentos';
  elsif t ~ '(^|[^a-z ]|(?<!\m(para|de|del|mi|tu)) )(cachorr[oa]s?|perrit[oa]s?|gatit[oa]s?|pollit[oa]s?|gallinas?|conejos?)\M' then
    que := 'animales';
  elsif t ~ '\m(falsificad[oa]s?|truch[oa]s? de marca|replicas? de marca)\M' then
    que := 'productos falsificados';
  end if;
  if que is not null then
    raise exception 'Parece una publicación de %, que no están permitidos. Si no lo es, describilo con otras palabras.', que using errcode = 'P0001';
  end if;
end;
$$;

create function privado.controlar_actividad(valor text) returns void
language plpgsql immutable set search_path = ''
as $$
begin
  if privado.normalizar(valor) ~ '\m(apuestas?|casino|por plata|drogas?|armas? de fuego|picadas? de (autos?|motos?)|carreras? clandestinas?|rinas?|pelea de (gallos|perros))\M' then
    raise exception 'Parece una actividad ilegal o peligrosa, que no está permitida. Si no lo es, describila con otras palabras.' using errcode = 'P0001';
  end if;
end;
$$;

-- Avisos

create function privado.enlace_publicacion(p public.publicaciones) returns text
language sql immutable set search_path = ''
as $$ select p.modulo || '.html#' || case p.modulo when 'actividades' then 'actividad/' else 'publicacion/' end || p.id $$;

-- Crea una notificación, salvo que la persona haya silenciado ese tipo. Las que
-- se repiten sin leer (varios mensajes seguidos) se juntan en una.
create function privado.avisar(para uuid, tipo public.tipo_notificacion, mensaje text, enlace text default '', juntar boolean default false) returns void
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
  insert into public.notificaciones (usuario_id, tipo, mensaje, enlace) values (para, avisar.tipo, left(avisar.mensaje, 300), avisar.enlace);
  -- Las viejas se borran solas, para cuidar el espacio.
  delete from public.notificaciones n where n.usuario_id = para and n.creado_en < now() - interval '120 days';
end;
$$;

-- Avisa a quienes tienen una solicitud en alguno de esos estados.
create function privado.avisar_solicitantes(p public.publicaciones, estados public.estado_solicitud[], tipo public.tipo_notificacion, mensaje text) returns void
language sql security definer set search_path = ''
as $$
  select privado.avisar(s.autor_id, avisar_solicitantes.tipo, mensaje, privado.enlace_publicacion(p))
  from public.solicitudes s where s.publicacion_id = p.id and s.estado = any (estados);
$$;

create function privado.avisar_moderacion(permiso public.permiso_moderacion, mensaje text, enlace text) returns void
language sql security definer set search_path = ''
as $$
  select privado.avisar(r.usuario_id, 'moderacion', mensaje, enlace, true) from public.roles_usuario r
  where r.rol = 'administrador' or (r.rol = 'moderador' and permiso = any (r.permisos));
$$;

create function privado.registrar(accion text, motivo text, usuario uuid default null, objetivo text default '') returns void
language sql security definer set search_path = ''
as $$
  insert into public.registro_moderacion (actor_id, accion, motivo, usuario_id, objetivo)
  values (auth.uid(), accion, left(coalesce(motivo, ''), 500), usuario, left(coalesce(objetivo, ''), 200));
$$;

-- Lugares y vigencia

-- Lugares libres. Quien llama tiene que haber bloqueado la publicación.
create function privado.lugares_libres(p public.publicaciones) returns integer
language plpgsql stable security definer set search_path = ''
as $$
declare
  ocupados integer;
  total integer;
begin
  select coalesce(sum(cantidad), 0) into ocupados from public.solicitudes where publicacion_id = p.id and estado = 'aceptada';
  if p.modulo = 'viajes' then
    select case when tipo = 'ofrece' then lugares - ocupados when ocupados > 0 then 0 else pasajeros end into total from public.viajes where id = p.id;
  elsif p.modulo = 'ayuda' then
    total := case when ocupados > 0 then 0 else 1 end;
  elsif p.modulo = 'actividades' then
    select coalesce(cupo - ocupados, 100000) into total from public.actividades where id = p.id;
  end if;
  return greatest(coalesce(total, 0), 0);
end;
$$;

-- true si sigue abierta y no venció. No mira los lugares.
create function privado.recibe_solicitudes(p public.publicaciones) returns boolean
language plpgsql stable security definer set search_path = ''
as $$
declare
  ahora timestamp := privado.ahora();
  vigente boolean;
begin
  if p.oculta_en is not null or p.archivada_en is not null then return false; end if;
  if p.modulo = 'viajes' then
    select case when dias = '{}' then fecha + hora > ahora else ahora::date < fecha + 30 end into vigente from public.viajes where id = p.id;
    return p.estado = 'abierta' and vigente;
  elsif p.modulo = 'ayuda' then
    select ahora::date <= case when fecha is null or categoria = 'perdidos' then (p.publicada_en at time zone 'America/Argentina/Salta')::date + 30 else fecha end
    into vigente from public.ayudas where id = p.id;
    return p.estado = 'abierta' and vigente;
  elsif p.modulo = 'clasificados' then
    return p.estado in ('activo', 'reservado') and ahora::date <= (p.publicada_en at time zone 'America/Argentina/Salta')::date + 30;
  elsif p.modulo = 'actividades' then
    select case
      when modalidad = 'interes' then p.estado <> 'inactivo'
      when frecuencia is null then p.estado = 'abierta' and fecha + desde > ahora
      else p.estado = 'abierta' and ahora::date <= coalesce(fin, fecha + 180)
    end into vigente from public.actividades where id = p.id;
    return vigente;
  end if;
  return false;
end;
$$;

-- Una publicación mía, bloqueada hasta el final de la operación.
create function privado.mi_publicacion(p_id uuid) returns public.publicaciones
language plpgsql security definer set search_path = ''
as $$
declare
  yo uuid := privado.exigir_cuenta();
  p public.publicaciones;
begin
  select * into p from public.publicaciones where id = p_id and autor_id = yo for update;
  if p.id is null then
    raise exception 'Solo quien publicó puede hacer este cambio.' using errcode = 'insufficient_privilege';
  end if;
  return p;
end;
$$;

revoke execute on all functions in schema privado from public, anon, authenticated;
-- Las usan las restricciones de perfiles y las políticas, con el rol de quien edita.
grant execute on function privado.texto_publico_valido(text) to authenticated;
grant execute on function privado.foto_visible(text) to anon, authenticated;
grant execute on function privado.cuenta_activa(uuid) to authenticated;

-- Una cuenta suspendida no puede cambiar lo que ven los demás.
alter policy "Cada persona edita su perfil" on public.perfiles
  using (id = (select auth.uid()) and (select privado.cuenta_activa(auth.uid())))
  with check (id = (select auth.uid()));
