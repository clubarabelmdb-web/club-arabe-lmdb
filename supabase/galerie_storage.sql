-- Migration pour rendre les images de la galerie accessibles sur le site public.
-- A executer une fois dans Supabase SQL Editor.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'galerie',
  'galerie',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];

drop policy if exists "Galerie lecture publique" on storage.objects;
create policy "Galerie lecture publique"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'galerie');

drop policy if exists "Galerie upload administrateur" on storage.objects;
create policy "Galerie upload administrateur"
on storage.objects for insert
to authenticated
with check (bucket_id = 'galerie' and public.est_administrateur());

drop policy if exists "Galerie modification administrateur" on storage.objects;
create policy "Galerie modification administrateur"
on storage.objects for update
to authenticated
using (bucket_id = 'galerie' and public.est_administrateur())
with check (bucket_id = 'galerie' and public.est_administrateur());

drop policy if exists "Galerie suppression administrateur" on storage.objects;
create policy "Galerie suppression administrateur"
on storage.objects for delete
to authenticated
using (bucket_id = 'galerie' and public.est_administrateur());
