-- Depósito privado para las fotos de perfil. La página las reduce y les quita
-- los metadatos antes de subirlas. Se ven con enlaces temporales.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatares', 'avatares', false, 512000, array['image/webp', 'image/jpeg']);

-- true si la preferencia de esa persona permite que otros vean su foto actual.
create function privado.foto_visible(ruta text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.perfiles p
    join public.preferencias_privacidad pr on pr.usuario_id = p.id
    where p.foto = ruta and pr.mostrar_foto
      and (pr.perfil_para = 'todos' or (select auth.uid()) is not null)
  );
$$;
revoke execute on function privado.foto_visible(text) from public;
grant execute on function privado.foto_visible(text) to anon, authenticated;

create policy "Cada persona ve sus fotos" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Solo para pedir el enlace de una foto cuya ruta ya se conoce. Listar el
-- depósito no está permitido: mostraría los identificadores de los vecinos.
create policy "Las fotos se ven según las preferencias" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'avatares' and storage.operation() in ('storage.object.sign', 'object.sign') and privado.foto_visible(name));

create policy "Cada persona sube sus fotos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatares'
    and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}\.(webp|jpg)$')
  );

create policy "Cada persona borra sus fotos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = (select auth.uid())::text);
