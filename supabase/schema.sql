-- ============================================================
-- Schéma de base de données — Club Arabe LMDB
-- À exécuter dans Supabase : SQL Editor > New query > Run
-- ============================================================

-- Extension pour générer des UUID
create extension if not exists "uuid-ossp";

-- ------------------------------------------------------------
-- 1. INSCRIPTIONS (demandes en attente de validation)
-- ------------------------------------------------------------
create table if not exists inscriptions (
  id uuid primary key default uuid_generate_v4(),
  prenom text not null,
  nom text not null,
  classe text not null,
  telephone text not null,
  email text not null,
  annee_scolaire text not null,
  photo_url text,
  photo_public boolean not null default false,
  statut text not null default 'en_attente' check (statut in ('en_attente', 'accepte', 'refuse')),
  cree_le timestamptz not null default now(),
  traite_le timestamptz
);

alter table inscriptions drop column if exists user_id;

-- ------------------------------------------------------------
-- 2. MEMBRES (créés automatiquement après validation)
-- ------------------------------------------------------------
create table if not exists membres (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete set null,
  numero_membre text unique not null, -- ex: CA-LMDB-0001
  prenom text not null,
  nom text not null,
  classe text not null,
  telephone text not null,
  email text not null,
  annee_scolaire text not null,
  photo_url text,
  photo_public boolean not null default false,
  verification_token uuid not null unique default gen_random_uuid(),
  statut text not null default 'actif' check (statut in ('actif', 'suspendu')),
  inscription_id uuid references inscriptions(id),
  cree_le timestamptz not null default now()
);
grant select on public.journal_cartes_membres to authenticated;
grant all on public.journal_cartes_membres to service_role;

create unique index if not exists membres_inscription_id_uidx
  on membres (inscription_id)
  where inscription_id is not null;

create table if not exists journal_cartes_membres (
  id uuid primary key default gen_random_uuid(),
  membre_id uuid references membres(id) on delete set null,
  administrateur_user_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('delivree', 'suspendue', 'reactivee')),
  details jsonb not null default '{}'::jsonb,
  cree_le timestamptz not null default now()
);

-- Compteur pour générer les numéros de membre sans doublon
create table if not exists compteur_membres (
  id int primary key default 1,
  dernier_numero int not null default 0
);
insert into compteur_membres (id, dernier_numero) values (1, 0)
  on conflict (id) do nothing;

-- Fonction : génère le prochain numéro de membre (CA-LMDB-0001, 0002, ...)
create or replace function generer_numero_membre()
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

-- Fonction : valide une inscription -> crée le membre + numéro + carte
create or replace function valider_inscription(
  inscription_id_param uuid,
  administrateur_user_id_param uuid
)
returns membres
language plpgsql
security definer
set search_path = public
as $$
declare
  insc inscriptions;
  nouveau_membre membres;
begin
  if not exists (
    select 1 from public.administrateurs
    where user_id = administrateur_user_id_param
  ) then
    raise exception 'Administrateur invalide';
  end if;

  select * into insc
    from public.inscriptions
    where id = inscription_id_param
    for update;

  if insc is null then
    raise exception 'Inscription introuvable';
  end if;

  select * into nouveau_membre
    from public.membres
    where inscription_id = inscription_id_param
    for update;

  if found then
    update public.inscriptions
      set statut = 'accepte', traite_le = coalesce(traite_le, now())
      where id = inscription_id_param and statut = 'en_attente';
    return nouveau_membre;
  end if;

  if insc.statut != 'en_attente' then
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
    select 1 from public.administrateurs
    where user_id = administrateur_user_id_param
  ) then
    raise exception 'Administrateur invalide';
  end if;

  select * into membre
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

-- Fonction : refuse une inscription
create or replace function refuser_inscription(inscription_id_param uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update inscriptions
    set statut = 'refuse', traite_le = now()
    where id = inscription_id_param and statut = 'en_attente';
  if not found then
    raise exception 'Cette inscription est introuvable ou a déjà été traitée';
  end if;
end;
$$;

-- La validation et le refus passent par des routes serveur authentifiées.
revoke all on function public.valider_inscription(uuid, uuid) from public, anon, authenticated;
revoke all on function public.refuser_inscription(uuid) from public, anon, authenticated;
revoke all on function public.mettre_a_jour_statut_membre(uuid, text, uuid) from public, anon, authenticated;
revoke all on function public.generer_numero_membre() from public, anon, authenticated;
grant execute on function public.valider_inscription(uuid, uuid) to service_role;
grant execute on function public.mettre_a_jour_statut_membre(uuid, text, uuid) to service_role;
grant execute on function public.generer_numero_membre() to service_role;
grant execute on function public.refuser_inscription(uuid) to service_role;

-- ------------------------------------------------------------
-- 3. ADMINISTRATEURS
-- ------------------------------------------------------------
create table if not exists administrateurs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade,
  nom text not null,
  role text not null default 'admin' check (role in ('admin', 'super_admin')),
  cree_le timestamptz not null default now()
);

-- Vérifie le rôle sans réappliquer les politiques RLS de la table.
create or replace function public.est_administrateur()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.administrateurs where user_id = auth.uid()
  );
$$;

revoke all on function public.est_administrateur() from public;
grant execute on function public.est_administrateur() to authenticated;

-- ------------------------------------------------------------
-- 4. ACTUALITÉS
-- ------------------------------------------------------------
create table if not exists actualites (
  id uuid primary key default uuid_generate_v4(),
  titre text not null,
  description text not null,
  image_url text,
  auteur text,
  publie_le timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 5. ACTIVITÉS / ÉVÉNEMENTS
-- ------------------------------------------------------------
create table if not exists activites (
  id uuid primary key default uuid_generate_v4(),
  titre text not null,
  description text,
  date_activite date not null,
  heure text,
  lieu text,
  affiche_url text,
  programme text,
  cree_le timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 6. GALERIE (albums + photos)
-- ------------------------------------------------------------
create table if not exists albums (
  id uuid primary key default uuid_generate_v4(),
  titre text not null,
  description text,
  cree_le timestamptz not null default now()
);

create table if not exists photos (
  id uuid primary key default uuid_generate_v4(),
  album_id uuid references albums(id) on delete cascade,
  url text not null,
  legende text,
  ajoutee_le timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 7. MESSAGES (administration -> membres)
-- ------------------------------------------------------------
create table if not exists messages (
  id uuid primary key default uuid_generate_v4(),
  titre text not null,
  contenu text not null,
  cible_type text not null check (cible_type in ('tous', 'classe', 'membres')),
  cible_valeur text, -- ex: nom de la classe, ou liste d'ids séparés par virgule
  envoye_le timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 8. NOTIFICATIONS (par membre)
-- ------------------------------------------------------------
create table if not exists notifications (
  id uuid primary key default uuid_generate_v4(),
  membre_id uuid references membres(id) on delete cascade,
  titre text not null,
  message text not null,
  lue boolean not null default false,
  cree_le timestamptz not null default now()
);

create table if not exists membre_fcm_tokens (
  id uuid primary key default uuid_generate_v4(),
  membre_id uuid not null references membres(id) on delete cascade,
  token text not null unique,
  cree_le timestamptz not null default now()
);
create index if not exists membre_fcm_tokens_membre_id_idx on membre_fcm_tokens(membre_id);

-- ------------------------------------------------------------
-- 9. CONTACT (messages envoyés depuis la page contact)
-- ------------------------------------------------------------
create table if not exists messages_contact (
  id uuid primary key default uuid_generate_v4(),
  nom text not null,
  email text not null,
  sujet text,
  contenu text not null,
  cree_le timestamptz not null default now()
);

-- ============================================================
-- SÉCURITÉ (Row Level Security)
-- ============================================================
alter table inscriptions enable row level security;
alter table membres enable row level security;
alter table administrateurs enable row level security;
alter table actualites enable row level security;
alter table activites enable row level security;
alter table albums enable row level security;
alter table photos enable row level security;
alter table messages enable row level security;
alter table notifications enable row level security;
alter table membre_fcm_tokens enable row level security;
alter table messages_contact enable row level security;
alter table journal_cartes_membres enable row level security;

-- Permet de relancer ce fichier sans erreur si les policies existent déjà.
drop policy if exists "Inscription publique" on inscriptions;
drop policy if exists "Contact public" on messages_contact;
drop policy if exists "Actualités visibles par tous" on actualites;
drop policy if exists "Activités visibles par tous" on activites;
drop policy if exists "Albums visibles par tous" on albums;
drop policy if exists "Photos visibles par tous" on photos;
drop policy if exists "Un membre voit son profil" on membres;
drop policy if exists "Un membre voit ses notifications" on notifications;
drop policy if exists "Admin accès total inscriptions" on inscriptions;
drop policy if exists "Admin accès total membres" on membres;
drop policy if exists "Admin accès total actualites" on actualites;
drop policy if exists "Admin accès total activites" on activites;
drop policy if exists "Admin accès total albums" on albums;
drop policy if exists "Admin accès total photos" on photos;
drop policy if exists "Admin accès total messages" on messages;
drop policy if exists "Admin accès total contact" on messages_contact;
drop policy if exists "Admin voit tous les admins" on administrateurs;
drop policy if exists "Admin accès total jetons notifications" on membre_fcm_tokens;
drop policy if exists "Admin consulte le journal des cartes" on journal_cartes_membres;

-- Les demandes d’inscription sont créées par la route serveur; les visiteurs
-- peuvent toujours envoyer un message depuis le formulaire de contact.
create policy "Contact public" on messages_contact for insert to anon, authenticated with check (true);

-- Contenu public en lecture (vitrine du site)
create policy "Actualités visibles par tous" on actualites for select to anon, authenticated using (true);
create policy "Activités visibles par tous" on activites for select to anon, authenticated using (true);
create policy "Albums visibles par tous" on albums for select to anon, authenticated using (true);
create policy "Photos visibles par tous" on photos for select to anon, authenticated using (true);

-- Un membre connecté ne voit que sa propre fiche et ses propres notifications
create policy "Un membre voit son profil" on membres for select to authenticated using (auth.uid() = user_id);
create policy "Un membre voit ses notifications" on notifications for select to authenticated
  using (membre_id in (select id from membres where user_id = auth.uid()));

-- Les administrateurs ont un accès complet (vérifié via la table administrateurs)
create policy "Admin accès total inscriptions" on inscriptions for all to authenticated
  using (public.est_administrateur());
create policy "Admin accès total membres" on membres for all to authenticated
  using (public.est_administrateur());
create policy "Admin accès total actualites" on actualites for all to authenticated
  using (public.est_administrateur());
create policy "Admin accès total activites" on activites for all to authenticated
  using (public.est_administrateur());
create policy "Admin accès total albums" on albums for all to authenticated
  using (public.est_administrateur());
create policy "Admin accès total photos" on photos for all to authenticated
  using (public.est_administrateur());
create policy "Admin accès total messages" on messages for all to authenticated
  using (public.est_administrateur());
create policy "Admin accès total contact" on messages_contact for all to authenticated
  using (public.est_administrateur());
create policy "Admin voit tous les admins" on administrateurs for select to authenticated
  using (public.est_administrateur());
create policy "Admin consulte le journal des cartes" on journal_cartes_membres
  for select to authenticated using (public.est_administrateur());

-- Stockage public des images de la galerie.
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
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'galerie');

drop policy if exists "Galerie upload administrateur" on storage.objects;
create policy "Galerie upload administrateur"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'galerie' and public.est_administrateur());

drop policy if exists "Galerie modification administrateur" on storage.objects;
create policy "Galerie modification administrateur"
  on storage.objects for update to authenticated
  using (bucket_id = 'galerie' and public.est_administrateur())
  with check (bucket_id = 'galerie' and public.est_administrateur());

drop policy if exists "Galerie suppression administrateur" on storage.objects;
create policy "Galerie suppression administrateur"
  on storage.objects for delete to authenticated
  using (bucket_id = 'galerie' and public.est_administrateur());
create policy "Admin accès total jetons notifications" on membre_fcm_tokens for all to authenticated
  using (public.est_administrateur())
  with check (public.est_administrateur());

-- Recharger le cache PostgREST après les changements de structure.
notify pgrst, 'reload schema';

-- ============================================================
-- Pour créer ton premier compte admin :
-- 1. Crée un utilisateur dans Authentication > Users (email + mot de passe)
-- 2. Récupère son UUID
-- 3. Exécute :
--    insert into administrateurs (user_id, nom, role)
--    values ('UUID-COPIÉ-ICI', 'Nom Prénom', 'super_admin');
-- ============================================================
