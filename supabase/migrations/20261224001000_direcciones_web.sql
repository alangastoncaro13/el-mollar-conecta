-- Las publicaciones, las novedades de una actividad y los datos visibles del perfil
-- no admiten direcciones web: sirven para engañar. No alcanza a los emprendimientos,
-- que se revisan antes de publicarse y pueden enlazar su página, ni a los mensajes
-- privados.

-- La misma señal que controla la página (js/comunidad.js). En español es común
-- olvidar el espacio después de un punto ("de roble.Es linda"): por eso las
-- terminaciones que se confunden con palabras solo cuentan en minúscula o seguidas
-- de una barra.
create function privado.tiene_direccion_web(valor text) returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce(valor, '') ~* 'https?:|(^|[^a-z0-9])www\s?\.|(^|[^a-z0-9])punto com($|[^a-z0-9áéíóúüñ])'
    or coalesce(valor, '') ~* '[a-z0-9áéíóúüñ-]\.(com|net|org|ar|xyz)($|[^a-z0-9áéíóúüñ])'
    or coalesce(valor, '') ~ '[A-Za-z0-9áéíóúüñ-]\.(app|online|shop|store|site|link|click)($|[^A-Za-z0-9áéíóúüñ])'
    or coalesce(valor, '') ~* '[a-z0-9áéíóúüñ-]\.(me|ly|gl|gg|io|co|cc|be|es|info|top|club|live|app|online|shop|store|site|link|click)/[^\s]';
$$;

-- Igual que antes, más las direcciones web. Es "security definer" porque la usa el
-- control del perfil, que corre con los permisos de cada persona, y el esquema
-- "privado" está cerrado para ellas.
create or replace function privado.texto_publico_valido(valor text) returns boolean
language sql immutable security definer set search_path = ''
as $$
  select valor is null
    or (valor !~ '\S+@\S+\.\S+' and valor !~ '(\d[\s.()-]*){7,}' and not privado.tiene_direccion_web(valor));
$$;

create or replace function privado.controlar_texto(valor text, sin_precios boolean default false, con_patentes boolean default true) returns void
language plpgsql immutable set search_path = ''
as $$
declare sin_medidas text;
begin
  if coalesce(valor, '') = '' then return; end if;
  if valor ~ '\S+@\S+\.\S+' then
    raise exception 'No escribas correos: quedarían a la vista de todos.' using errcode = 'P0001';
  end if;
  if privado.tiene_direccion_web(valor) then
    raise exception 'No escribas direcciones de páginas web: pueden usarse para engañar.' using errcode = 'P0001';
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

revoke execute on function privado.tiene_direccion_web(text) from public, anon, authenticated;
