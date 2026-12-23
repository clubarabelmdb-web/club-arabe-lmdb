-- Migration: secure, idempotent member cards for existing Supabase projects.
-- Run in Supabase SQL Editor after backing up the project.

alter table public.inscriptions
  add column if not exists photo_public boolean not null default false;

alter table public.membres
  add column if not exists photo_public boolean not null default false,
  add column if not exists verification_token uuid default gen_random_uuid();

update public.membres
set verification_token = gen_random_uuid()
where verification_token is null;

alter table public.membres
  alter column verification_token set default gen_random_uuid(),
  alter column verification_token set not null;

create unique index if not exists membres_verification_token_uidx
  on public.membres (verification_token);

alter table public.membres
  drop constraint if exists membres_statut_check;

update public.membres
set statut = 'suspendu'
where statut = 'inactif';

alter table public.membres
  add constraint membres_statut_check
  check (statut in ('actif', 'suspendu'));

do $$
begin
  if exists (
    select 1
    from public.membres
    where inscription_id is not null
    group by inscription_id
    having count(*) > 1
  ) then
    raise exception 'Plusieurs membres sont liés à la même inscription. Résolvez ces doublons avant de relancer la migration.';
  end if;
end;
$$;

create unique index if not exists membres_inscription_id_uidx
  on public.membres (inscription_id)
  where inscription_id is not null;

insert into public.compteur_membres (id, dernier_numero)
values (1, 0)
on conflict (id) do nothing;

update public.compteur_membres
set dernier_numero = greatest(
  dernier_numero,
  coalesce(
    (
      select max(substring(numero_membre from '([0-9]+)$')::integer)
      from public.membres
      where numero_membre ~ '[0-9]+$'
    ),
    0
  )
)
where id = 1;

create table if not exists public.journal_cartes_membres (
  id uuid primary key default gen_random_uuid(),
  membre_id uuid references public.membres(id) on delete set null,
  administrateur_user_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('delivree', 'suspendue', 'reactivee')),
  details jsonb not null default '{}'::jsonb,
  cree_le timestamptz not null default now()
);

alter table public.journal_cartes_membres enable row level security;
drop policy if exists "Admin consulte le journal des cartes" on public.journal_cartes_membres;
create policy "Admin consulte le journal des cartes"
  on public.journal_cartes_membres
  for select to authenticated
  using (public.est_administrateur());
grant select on public.journal_cartes_membres to authenticated;
grant all on public.journal_cartes_membres to service_role;

create or replace function public.generer_numero_membre()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  nouveau_numero integer;
begin
  insert into public.compteur_membres (id, dernier_numero)
  values (1, 1)
  on conflict (id) do update
    set dernier_numero = public.compteur_membres.dernier_numero + 1
  returning dernier_numero into nouveau_numero;

  return 'CA-LMDB-' || lpad(nouveau_numero::text, 4, '0');
end;
$$;

create or replace function public.valider_inscription(
  inscription_id_param uuid,
  administrateur_user_id_param uuid
)
returns public.membres
language plpgsql
security definer
set search_path = public
as $$
declare
  insc public.inscriptions;
  nouveau_membre public.membres;
begin
  if not exists (
    select 1
    from public.administrateurs
    where user_id = administrateur_user_id_param
  ) then
    raise exception 'Administrateur invalide';
  end if;

  select *
    into insc
    from public.inscriptions
    where id = inscription_id_param
    for update;

  if not found then
    raise exception 'Inscription introuvable';
  end if;

  select *
    into nouveau_membre
    from public.membres
    where inscription_id = inscription_id_param
    for update;

  if found then
    update public.inscriptions
      set statut = 'accepte', traite_le = coalesce(traite_le, now())
      where id = inscription_id_param and statut = 'en_attente';
    return nouveau_membre;
  end if;

  if insc.statut <> 'en_attente' then
    raise exception 'Cette inscription a déjà été traitée';
  end if;

  insert into public.membres (
    numero_membre,
    prenom,
    nom,
    classe,
    telephone,
    email,
    annee_scolaire,
    photo_url,
    photo_public,
    inscription_id
  )
  values (
    public.generer_numero_membre(),
    insc.prenom,
    insc.nom,
    insc.classe,
    insc.telephone,
    insc.email,
    insc.annee_scolaire,
    insc.photo_url,
    insc.photo_public,
    insc.id
  )
  returning * into nouveau_membre;

  update public.inscriptions
    set statut = 'accepte', traite_le = now()
    where id = inscription_id_param;

  insert into public.notifications (membre_id, titre, message)
  values (
    nouveau_membre.id,
    'Inscription validée',
    'Félicitations ! Votre inscription au Club Arabe a été validée. Votre numéro de membre est '
      || nouveau_membre.numero_membre || '.'
  );

  insert into public.journal_cartes_membres (
    membre_id,
    administrateur_user_id,
    action,
    details
  )
  values (
    nouveau_membre.id,
    administrateur_user_id_param,
    'delivree',
    jsonb_build_object('numero_membre', nouveau_membre.numero_membre)
  );

  return nouveau_membre;
end;
$$;

create or replace function public.mettre_a_jour_statut_membre(
  membre_id_param uuid,
  statut_param text,
  administrateur_user_id_param uuid
)
returns public.membres
language plpgsql
security definer
set search_path = public
as $$
declare
  membre public.membres;
  ancien_statut text;
begin
  if statut_param not in ('actif', 'suspendu') then
    raise exception 'Statut de membre invalide';
  end if;

  if not exists (
    select 1
    from public.administrateurs
    where user_id = administrateur_user_id_param
  ) then
    raise exception 'Administrateur invalide';
  end if;

  select *
    into membre
    from public.membres
    where id = membre_id_param
    for update;

  if not found then
    raise exception 'Membre introuvable';
  end if;

  ancien_statut := membre.statut;
  if ancien_statut = statut_param then
    return membre;
  end if;

  update public.membres
    set statut = statut_param
    where id = membre_id_param
    returning * into membre;

  insert into public.journal_cartes_membres (
    membre_id,
    administrateur_user_id,
    action,
    details
  )
  values (
    membre.id,
    administrateur_user_id_param,
    case when statut_param = 'suspendu' then 'suspendue' else 'reactivee' end,
    jsonb_build_object('ancien_statut', ancien_statut, 'nouveau_statut', statut_param)
  );

  return membre;
end;
$$;

revoke all on function public.generer_numero_membre() from public, anon, authenticated;
grant execute on function public.generer_numero_membre() to service_role;

drop function if exists public.valider_inscription(uuid);
revoke all on function public.valider_inscription(uuid, uuid) from public, anon, authenticated;
grant execute on function public.valider_inscription(uuid, uuid) to service_role;

revoke all on function public.mettre_a_jour_statut_membre(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.mettre_a_jour_statut_membre(uuid, text, uuid) to service_role;

notify pgrst, 'reload schema';
