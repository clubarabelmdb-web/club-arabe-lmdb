-- Exécuter dans SQL Editor pour un projet Supabase déjà configuré.
-- Les demandes publiques sont maintenant enregistrées par une route serveur
-- et seules les routes serveur authentifiées peuvent valider ou refuser.
drop policy if exists "Inscription publique" on public.inscriptions;
alter function public.valider_inscription(uuid) set search_path = public;

revoke all on function public.valider_inscription(uuid) from public, anon, authenticated;
revoke all on function public.refuser_inscription(uuid) from public, anon, authenticated;
grant execute on function public.valider_inscription(uuid) to service_role;
grant execute on function public.refuser_inscription(uuid) to service_role;

create or replace function public.refuser_inscription(inscription_id_param uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.inscriptions
    set statut = 'refuse', traite_le = now()
    where id = inscription_id_param and statut = 'en_attente';
  if not found then
    raise exception 'Cette inscription est introuvable ou a déjà été traitée';
  end if;
end;
$$;

revoke all on function public.refuser_inscription(uuid) from public, anon, authenticated;
grant execute on function public.refuser_inscription(uuid) to service_role;
