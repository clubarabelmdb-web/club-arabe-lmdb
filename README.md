# Club Arabe — Lycée Maba Diakhou Ba

Site web du Club Arabe : présentation, inscription en ligne, validation des
membres, numéros de membre automatiques, cartes numériques avec QR code,
espace membre, tableau de bord admin, actualités et galerie.

**Stack (100% gratuite) :**
- [Next.js](https://nextjs.org) — site + pages
- [Supabase](https://supabase.com) — base de données PostgreSQL + authentification + stockage photos
- [Vercel](https://vercel.com) — hébergement du site

---

## 1. Installer le projet en local

```bash
npm install
cp .env.local.example .env.local
```

## 2. Créer le projet Supabase (gratuit)

1. Va sur [supabase.com](https://supabase.com) → crée un compte → **New project**.
2. Une fois le projet créé, va dans **Project Settings > API**.
3. Copie **Project URL** et **anon public key** dans ton fichier `.env.local` :

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=xxxxxxxxxxxx
```

## 3. Créer les tables de la base de données

1. Dans Supabase, ouvre **SQL Editor > New query**.
2. Colle tout le contenu du fichier `supabase/schema.sql` de ce projet.
3. Clique **Run**. Toutes les tables, fonctions et sécurités sont créées
   automatiquement.

## 4. Créer le stockage pour les photos

1. Dans Supabase, va dans **Storage > New bucket**.
2. Crée un bucket nommé exactement `photos-membres`, et coche **Public bucket**.
3. Crée un second bucket `galerie`, coche **Public bucket**, puis exécute
   `supabase/galerie_storage.sql` dans le SQL Editor. Ce script garantit que les
   images peuvent être lues publiquement et ne peuvent être ajoutées ou supprimées
   que par un administrateur authentifié.

## 5. Créer ton premier compte administrateur

1. Dans Supabase, va dans **Authentication > Users > Add user**.
2. Crée un utilisateur avec ton e-mail et un mot de passe.
3. Copie son **UID** (identifiant affiché dans la liste).
4. Retourne dans **SQL Editor** et exécute (en remplaçant l'UID et ton nom) :

```sql
insert into administrateurs (user_id, nom, role)
values ('UID-COPIÉ-ICI', 'Ton Nom', 'super_admin');
```

5. Tu peux maintenant te connecter sur `/admin` avec cet e-mail et ce mot de
   passe.

### Cartes officielles des membres

Pour une base Supabase déjà en service, exécute `supabase/member_cards.sql`
dans **SQL Editor avant de déployer le code des cartes**. Cette migration
ajoute les jetons QR privés, le consentement photo et le journal des actions,
et rend la validation d’inscription idempotente. Le numéro conserve le format
existant `CA-LMDB-####`; aucun nouveau préfixe n’est adopté.

Configure `NEXT_PUBLIC_SITE_URL` avec l’URL publique exacte du site afin que les
QR codes pointent vers `/verification-membre/<jeton>`. La page publique ne
révèle la photo que si le membre a expressément autorisé sa publication. La clé
`SUPABASE_SERVICE_ROLE_KEY` reste une variable serveur et ne doit jamais être
préfixée par `NEXT_PUBLIC_`.

Pour une base de données déjà installée, exécute également
`supabase/administrateurs.sql` dans le SQL Editor de Supabase. Une fois connecté
avec un compte `super_admin`, ouvre **Administrateurs** depuis le tableau de
bord pour créer un compte administrateur en renseignant son e-mail et son mot
de passe. Aucun e-mail d'invitation n'est envoyé. Si l'adresse correspond à un
compte déjà existant, son mot de passe est remplacé par celui défini ici.
Un super-administrateur peut aussi retirer l'accès d'un autre administrateur
depuis la même page; cela ne supprime pas son compte utilisateur. Son propre
accès et le dernier super-administrateur ne peuvent pas être supprimés.
Ajoute `SUPABASE_SERVICE_ROLE_KEY` dans les variables d'environnement de
déploiement : cette clé est utilisée uniquement par le serveur pour créer les
comptes et ne doit jamais être exposée dans le navigateur.

### E-mails d’inscription et d’activation

Les demandes reçues depuis `/inscription` déclenchent un accusé de réception.
Après validation dans le tableau de bord, le site envoie un lien sécurisé à
usage unique permettant au membre de choisir lui-même son mot de passe.

1. Active la validation en deux étapes sur le compte Google
   `clubarabelmdb@gmail.com`, puis crée un **mot de passe d’application**
   (sécurité du compte Google > mots de passe des applications). N’utilise pas
   le mot de passe habituel du compte Google.
2. Dans **Vercel > Settings > Environment Variables**, ajoute
   `GMAIL_SMTP_USER=clubarabelmdb@gmail.com`,
   `GMAIL_APP_PASSWORD` avec le mot de passe d’application, et
   `NEXT_PUBLIC_SITE_URL=https://club-arabe-lmdb.vercel.app`. Ajoute-les aux
   environnements Production, Preview et Development selon tes besoins, puis
   redéploie.
3. Dans Supabase, ouvre **Authentication > URL Configuration** et autorise
   `https://club-arabe-lmdb.vercel.app/membre/definir-mot-de-passe` dans
   **Redirect URLs**. Ajoute aussi
   `https://club-arabe-lmdb.vercel.app/membre/definir-mot-de-passe?destination=admin`
   pour la récupération du mot de passe administrateur.
4. Pour une base déjà installée, exécute
   `supabase/email_activation_security.sql` dans le **SQL Editor**. Cela retire
   l’insertion anonyme et les appels publics aux fonctions de validation; les
   demandes et décisions passent par les routes serveur protégées.

Ne partage jamais le mot de passe d’application dans le code ou le chat.
Si l’envoi de l’accusé de réception échoue, la demande reste enregistrée et le
formulaire l’indique; les détails techniques sont disponibles dans les journaux
Vercel. Depuis l’onglet Membres, un administrateur peut renvoyer le lien
d’activation.

Depuis `/admin`, le lien « Mot de passe oublié ? » envoie un e-mail de
récupération vers le formulaire de définition du mot de passe administrateur.
Utilise ce lien plutôt que l’envoi de récupération depuis le tableau de bord
Supabase, qui peut rediriger vers la page d’accueil publique selon sa
configuration.

Une adresse e-mail déjà liée à une fiche membre ou à une demande en attente ne
peut pas servir à une nouvelle inscription. Pour permettre une nouvelle
inscription, un administrateur doit supprimer la fiche membre depuis le tableau
de bord; cette action supprime également son compte d’accès.

La publication d’une nouvelle actualité ou activité envoie une notification aux
adresses des membres actifs. Les destinataires sont en copie cachée; les
publications existantes ne sont pas envoyées rétroactivement.

## Référencement Google

Après le déploiement, le site fournit `/robots.txt` et `/sitemap.xml` pour aider
les moteurs de recherche à explorer les pages publiques. Les espaces admin,
membre et les routes API sont exclus de l’indexation.

Pour accélérer l’indexation, ajoute `https://club-arabe-lmdb.vercel.app` dans
Google Search Console, vérifie la propriété, puis soumets
`https://club-arabe-lmdb.vercel.app/sitemap.xml`. L’apparition dans Google peut
prendre plusieurs jours et n’est pas garantie par le simple envoi du sitemap.

Les assistants IA utilisent l'API Gemini. Pour les activer, crée
une clé API dans Google AI Studio puis ajoute-la dans les variables
d'environnement Vercel sous `GEMINI_API_KEY` (sans préfixe `NEXT_PUBLIC_`).
Cette clé reste côté serveur. L'assistant est réservé aux administrateurs,
répond aux questions générales sur le site et ne consulte ni ne modifie les
données des membres. Dans l'espace membre, l'assistant peut répondre à partir
de la fiche et des paiements du seul membre connecté; il ne modifie aucun
compte ni paiement. Pour ce service personnalisé, le nom, le numéro de membre,
la classe, le statut et jusqu'aux 20 paiements récents sont transmis à Google
Gemini. Le site ne conserve pas les conversations. Ne partage pas de mot de
passe, de clé ou d'information personnelle supplémentaire dans les questions.
L'espace membre affiche également les 100 paiements les plus récents du membre
connecté, sans permettre leur modification. Chaque paiement dispose d'un reçu
imprimable ou enregistrable en PDF depuis le navigateur.
La carte de membre peut être téléchargée en image PNG avec son QR code, le
numéro de membre et les informations affichées dans l'espace personnel.
Les administrateurs peuvent envoyer une annonce à tous les membres ou à une
classe précise; les notifications push sont limitées aux abonnés de cette
audience, tandis que l'annonce est aussi enregistrée dans leur espace membre.

## 6. Lancer le site en local

```bash
npm run dev
```

Ouvre [http://localhost:3000](http://localhost:3000).

---

## 7. Mettre le site en ligne gratuitement (Vercel)

1. Mets ce projet sur GitHub (crée un dépôt, `git init`, `git add .`,
   `git commit`, `git push`).
2. Va sur [vercel.com](https://vercel.com) → connecte-toi avec GitHub →
   **Add New Project** → sélectionne ton dépôt.
3. Dans les réglages du projet Vercel, ajoute les mêmes variables
d'environnement que dans `.env.local` (`NEXT_PUBLIC_SUPABASE_URL` et
`NEXT_PUBLIC_SUPABASE_ANON_KEY` et `SUPABASE_SERVICE_ROLE_KEY`). La clé
`SUPABASE_SERVICE_ROLE_KEY` ne doit jamais être préfixée par `NEXT_PUBLIC_`.
4. Clique **Deploy**. Ton site sera en ligne sur une adresse du type
   `club-arabe-lmdb.vercel.app` (tu pourras ajouter un nom de domaine plus
   tard si tu en achètes un).

Pour une base Supabase déjà en service, exécute d'abord
`supabase/administrateurs.sql`, puis `supabase/push_notifications.sql`, dans
**SQL Editor**. Chaque membre doit ensuite autoriser les notifications sur
chaque appareil depuis son espace membre pour recevoir les annonces lorsque le
site est fermé.

---

## Ce qui est déjà fonctionnel dans cette première version

- ✅ Page d'accueil, À propos, Actualités, Galerie, Contact
- ✅ Formulaire d'inscription en ligne (avec photo facultative)
- ✅ Flux de validation sécurisé : demande → en attente → admin accepte/refuse → e-mail d'activation
- ✅ Génération automatique du numéro de membre (`CA-LMDB-0001`, ...)
- ✅ Création automatique de la carte de membre + notification
- ✅ Tableau de bord admin (statistiques, demandes, liste des membres)
- ✅ Espace membre avec carte numérique + QR code + notifications
- ✅ Historique personnel des cotisations et paiements dans l'espace membre
- ✅ Reçus de paiement imprimables / enregistrables en PDF
- ✅ Carte de membre téléchargeable en PNG
- ✅ Notifications administrateur ciblées sur tous les membres ou une classe
- ✅ Base de données complète (actualités, activités, galerie, messages)
- ✅ Sécurité par Row Level Security (RLS) sur toutes les tables

## Prochaines étapes possibles

- Publication/édition des actualités et albums photos depuis le tableau de
  bord admin (actuellement à faire directement dans Supabase, en attendant
  une interface dédiée)
- Export PDF de la carte de membre
- Messagerie ciblée (par classe / membres choisis) depuis l'admin
- Page « Activités et événements » avec archives

N'hésite pas à revenir vers moi pour construire une de ces parties.
