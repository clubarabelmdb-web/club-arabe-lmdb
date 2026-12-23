"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabaseClient";

type Inscription = {
  id: string;
  prenom: string;
  nom: string;
  classe: string;
  telephone: string;
  email: string;
  annee_scolaire: string;
  statut: string;
  cree_le: string;
  photo_url: string | null;
};

type Membre = {
  id: string;
  numero_membre: string;
  prenom: string;
  nom: string;
  classe: string;
  telephone: string;
  email: string;
  annee_scolaire: string;
  statut: string;
  photo_url: string | null;
};

export default function Dashboard() {
  const router = useRouter();
  const supabase = createClient();

  const [pret, setPret] = useState(false);
  const [inscriptions, setInscriptions] = useState<Inscription[]>([]);
  const [membres, setMembres] = useState<Membre[]>([]);
  const [superAdmin, setSuperAdmin] = useState(false);
  const [onglet, setOnglet] = useState<"demandes" | "membres">("demandes");
  const [enCours, setEnCours] = useState<string | null>(null);
  const [copie, setCopie] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    verifierAccesEtCharger();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function verifierAccesEtCharger() {
    const { data: session } = await supabase.auth.getUser();
    if (!session.user) {
      router.push("/admin");
      return;
    }
    const { data: admin } = await supabase
      .from("administrateurs")
      .select("id, role")
      .eq("user_id", session.user.id)
      .maybeSingle();

    if (!admin) {
      router.push("/admin");
      return;
    }

    setSuperAdmin(admin.role === "super_admin");
    await chargerDonnees();
    setPret(true);
  }

  async function chargerDonnees() {
    const { data: insc } = await supabase
      .from("inscriptions")
      .select("*")
      .order("cree_le", { ascending: false });
    setInscriptions((insc as Inscription[]) ?? []);

    const { data: mem } = await supabase
      .from("membres")
      .select("id, numero_membre, prenom, nom, classe, telephone, email, annee_scolaire, statut, photo_url")
      .order("cree_le", { ascending: false });
    setMembres((mem as Membre[]) ?? []);
  }

  async function appelerApiAdmin(url: string, corps: Record<string, string>) {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) throw new Error("Ta session a expiré. Reconnecte-toi.");

    const reponse = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionData.session.access_token}`,
      },
      body: JSON.stringify(corps),
    });
    const resultat: unknown = await reponse.json();
    if (!resultat || typeof resultat !== "object") {
      throw new Error("Réponse invalide du serveur.");
    }
    const donnees = resultat as { error?: unknown; membre?: unknown };
    if (!reponse.ok) {
      throw new Error(
        typeof donnees.error === "string" ? donnees.error : "La demande a échoué."
      );
    }
    return donnees;
  }

  async function valider(id: string) {
    setEnCours(id);
    try {
      const resultat = await appelerApiAdmin("/api/admin/inscriptions", {
        inscriptionId: id,
        action: "valider",
      });
      if (!resultat.membre || typeof resultat.membre !== "object" || !("id" in resultat.membre)) {
        throw new Error("La validation n’a retourné aucune fiche membre.");
      }
      const membreId = (resultat.membre as { id: unknown }).id;
      if (typeof membreId !== "string") {
        throw new Error("La fiche membre retournée est invalide.");
      }
      await appelerApiAdmin("/api/creer-compte-membre", { membreId });
      setNotice("Demande validée. Un lien sécurisé pour choisir son mot de passe a été envoyé par e-mail.");
    } catch (error) {
      setNotice(
        `${error instanceof Error ? error.message : "Erreur inattendue."} Si la demande est déjà validée, renvoie le lien depuis l’onglet Membres.`
      );
    }
    await chargerDonnees();
    setEnCours(null);
  }

  async function refuser(id: string) {
    setEnCours(id);
    try {
      await appelerApiAdmin("/api/admin/inscriptions", {
        inscriptionId: id,
        action: "refuser",
      });
      setNotice("Demande refusée.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Impossible de refuser cette demande.");
    }
    await chargerDonnees();
    setEnCours(null);
  }

  async function envoyerLienActivation(m: Membre) {
    setEnCours(m.id);
    try {
      await appelerApiAdmin("/api/creer-compte-membre", { membreId: m.id });
      setNotice(`Le lien d’activation a été envoyé à ${m.email}.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Impossible d’envoyer le lien d’activation.");
    }
    setEnCours(null);
  }

  async function copierMessage(m: Membre) {
    const message = `Salam alaykoum ${m.prenom},\n\nTon inscription au Club Arabe LMDB est officiellement validée ! 🎉\nNuméro de membre : ${m.numero_membre}\n\nUn e-mail contenant un lien sécurisé pour activer ton espace et choisir ton mot de passe a été envoyé à ton adresse. Vérifie aussi tes courriers indésirables.\n\nRejoins notre groupe WhatsApp du club pour ne rien manquer : https://chat.whatsapp.com/DSuk1LcsinpA2dQe6Pu0aJ?s=sw&p=a&mlu=4&ilr=4\n\nAu plaisir de te voir bientôt !`;
    await navigator.clipboard.writeText(message);
    setCopie(m.id);
    setTimeout(() => setCopie(null), 2000);
  }

  function exporterCSV() {
    const entetes = ["Numero", "Prenom", "Nom", "Classe", "Telephone", "Email", "Annee scolaire", "Statut"];
    const lignes = membres.map((m) => [
      m.numero_membre,
      m.prenom,
      m.nom,
      m.classe,
      m.telephone,
      m.email,
      m.annee_scolaire,
      m.statut,
    ]);
    const csv = [entetes, ...lignes]
      .map((ligne) => ligne.map((champ) => `"${String(champ).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const lien = document.createElement("a");
    lien.href = url;
    lien.download = `membres-club-arabe-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(lien);
    lien.click();
    document.body.removeChild(lien);
    URL.revokeObjectURL(url);
  }

  async function supprimerMembre(id: string, nomComplet: string) {
    const confirmation = window.confirm(
      `Supprimer définitivement ${nomComplet} ? Cette action est irréversible.`
    );
    if (!confirmation) return;

    setEnCours(id);
    try {
      await appelerApiAdmin("/api/admin/membres", { membreId: id });
      setNotice("La fiche membre et son compte d’accès ont été supprimés.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Impossible de supprimer ce membre.");
    }
    await chargerDonnees();
    setEnCours(null);
  }

  if (!pret) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#07162f] text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-skyclub" />
          <p className="text-sm text-white/60">Vérification des accès...</p>
        </div>
      </main>
    );
  }

  const enAttente = inscriptions.filter((i) => i.statut === "en_attente");

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-navyclub lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="fixed hidden h-screen w-[240px] flex-col border-r border-white/10 bg-[#07162f] px-4 py-6 text-white lg:flex">
        <Link href="/" className="mb-8 flex items-center gap-3 px-2 no-underline">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-skyclub font-display text-lg font-bold text-navyclub">A</span>
          <span>
            <strong className="block font-display text-sm">Club Arabe</strong>
            <small className="text-[10px] uppercase tracking-[0.16em] text-white/40">Administration</small>
          </span>
        </Link>
        <nav className="space-y-1 text-sm">
          <Link href="/admin/dashboard" className="flex rounded-xl bg-white/10 px-3 py-2.5 font-semibold text-white no-underline">Vue générale</Link>
          <Link href="/admin/cartes" className="block rounded-xl px-3 py-2.5 text-white/55 no-underline transition hover:bg-white/5 hover:text-white">Cartes membres</Link>
          <Link href="/admin/verification" className="block rounded-xl px-3 py-2.5 text-white/55 no-underline transition hover:bg-white/5 hover:text-white">Scanner une carte</Link>
          <Link href="/admin/paiements" className="block rounded-xl px-3 py-2.5 text-white/55 no-underline transition hover:bg-white/5 hover:text-white">Paiements</Link>
          <Link href="/admin/actualites" className="block rounded-xl px-3 py-2.5 text-white/55 no-underline transition hover:bg-white/5 hover:text-white">Actualités</Link>
          <Link href="/admin/activites" className="block rounded-xl px-3 py-2.5 text-white/55 no-underline transition hover:bg-white/5 hover:text-white">Activités</Link>
          <Link href="/admin/galerie" className="block rounded-xl px-3 py-2.5 text-white/55 no-underline transition hover:bg-white/5 hover:text-white">Galerie</Link>
          <Link href="/admin/notifications" className="block rounded-xl px-3 py-2.5 text-white/55 no-underline transition hover:bg-white/5 hover:text-white">Notifications</Link>
          <Link href="/admin/assistant" className="block rounded-xl px-3 py-2.5 text-white/55 no-underline transition hover:bg-white/5 hover:text-white">Assistant IA</Link>
          {superAdmin && (
            <Link href="/admin/administrateurs" className="block rounded-xl px-3 py-2.5 text-white/55 no-underline transition hover:bg-white/5 hover:text-white">Administrateurs</Link>
          )}
        </nav>
        <button
          type="button"
          onClick={async () => {
            await supabase.auth.signOut();
            router.push("/admin");
          }}
          className="mt-auto rounded-xl border border-white/10 px-3 py-2.5 text-left text-sm text-white/55 transition hover:border-red-400/30 hover:text-red-200"
        >
          Se déconnecter
        </button>
      </aside>

      <div className="lg:col-start-2">
        <header className="sticky top-14 z-20 flex h-[72px] items-center justify-between border-b border-[#dfe7f1] bg-white/90 px-5 backdrop-blur-xl sm:px-8 lg:top-0">
          <div>
            <p className="mb-0 text-xs font-bold uppercase tracking-[0.14em] text-[#7790af]">Espace administrateur</p>
            <h1 className="mb-0 font-display text-xl text-navyclub sm:text-2xl">Tableau de bord</h1>
          </div>
          <Link href="/" className="rounded-full border border-[#dfe7f1] px-4 py-2 text-sm font-semibold text-navyclub no-underline transition hover:border-electric hover:text-electric">
            Voir le site
          </Link>
        </header>

        <div className="mx-auto max-w-[1400px] px-5 py-7 sm:px-8">
          {notice && (
            <p role="status" className="mb-5 rounded-2xl border border-electric/15 bg-white px-5 py-4 text-sm shadow-soft">
              {notice}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[20px] border border-[#e1e8f1] bg-white p-5 shadow-[0_10px_30px_rgba(28,67,117,0.05)]">
              <p className="mb-1 text-sm text-[#7890aa]">Membres actifs</p>
              <p className="mb-0 text-3xl font-bold text-navyclub">{membres.length}</p>
            </div>
            <div className="rounded-[20px] border border-[#e1e8f1] bg-white p-5 shadow-[0_10px_30px_rgba(28,67,117,0.05)]">
              <p className="mb-1 text-sm text-[#7890aa]">Demandes en attente</p>
              <p className="mb-0 text-3xl font-bold text-electric">{enAttente.length}</p>
            </div>
            <Link href="/admin/paiements" className="rounded-[20px] border border-[#e1e8f1] bg-white p-5 no-underline shadow-[0_10px_30px_rgba(28,67,117,0.05)] transition hover:-translate-y-1 hover:border-skyclub">
              <p className="mb-1 text-sm text-[#7890aa]">Gestion financière</p>
              <p className="mb-0 text-lg font-bold text-navyclub">Ouvrir</p>
            </Link>
            <Link href="/admin/actualites" className="rounded-[20px] border border-[#e1e8f1] bg-white p-5 no-underline shadow-[0_10px_30px_rgba(28,67,117,0.05)] transition hover:-translate-y-1 hover:border-skyclub">
              <p className="mb-1 text-sm text-[#7890aa]">Contenu du site</p>
              <p className="mb-0 text-lg font-bold text-navyclub">Publier</p>
            </Link>
          </div>

          <section className="mt-7 overflow-hidden rounded-[24px] border border-[#e1e8f1] bg-white shadow-[0_14px_40px_rgba(28,67,117,0.06)]">
            <div className="flex border-b border-[#edf1f6] px-5 sm:px-6">
              {(["demandes", "membres"] as const).map((o) => (
                <button
                  key={o}
                  onClick={() => setOnglet(o)}
                  className={`border-b-2 px-1 py-5 text-sm font-semibold transition sm:mr-8 ${
                    onglet === o
                      ? "border-electric text-navyclub"
                      : "border-transparent text-[#7890aa]"
                  }`}
                >
                  {o === "demandes" ? `Demandes · ${enAttente.length}` : `Membres · ${membres.length}`}
                </button>
              ))}
            </div>

            <div className="p-5 sm:p-6">
              {onglet === "demandes" ? (
                enAttente.length === 0 ? (
                  <div className="py-16 text-center">
                    <p className="mb-1 font-semibold text-navyclub">Toutes les demandes ont été traitées</p>
                    <p className="mb-0 text-sm text-[#7890aa]">Les nouvelles inscriptions apparaîtront ici.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {enAttente.map((i) => (
                      <div key={i.id} className="flex flex-col gap-4 rounded-2xl border border-[#edf1f6] p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-center gap-3">
                          {i.photo_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={i.photo_url} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                          ) : (
                            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blueclubLight font-bold text-navyclub">
                              {i.prenom[0]}{i.nom[0]}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="mb-0 font-bold text-navyclub">{i.prenom} {i.nom}</p>
                            <p className="mb-0 truncate text-sm text-[#7890aa]">{i.classe} · {i.annee_scolaire} · {i.telephone}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button className="rounded-xl bg-navyclub px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-electric disabled:opacity-50" disabled={enCours === i.id} onClick={() => valider(i.id)}>Valider</button>
                          <button className="rounded-xl border border-[#dfe7f1] px-4 py-2.5 text-sm font-semibold text-[#7890aa] transition hover:border-red-300 hover:text-red-600 disabled:opacity-50" disabled={enCours === i.id} onClick={() => refuser(i.id)}>Refuser</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : membres.length === 0 ? (
                <p className="py-16 text-center text-[#7890aa]">Aucun membre pour le moment.</p>
              ) : (
                <>
                  <div className="mb-4 flex justify-end">
                    <button className="rounded-xl border border-[#dfe7f1] px-4 py-2.5 text-sm font-semibold text-navyclub transition hover:border-electric" onClick={exporterCSV}>Exporter en CSV</button>
                  </div>
                  <div className="space-y-3">
                    {membres.map((m) => (
                      <div key={m.id} className="flex flex-col gap-4 rounded-2xl border border-[#edf1f6] p-4 xl:flex-row xl:items-center xl:justify-between">
                        <div className="flex items-center gap-3">
                          {m.photo_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={m.photo_url} alt="" className="h-12 w-12 rounded-xl object-cover" />
                          ) : (
                            <div className="grid h-12 w-12 place-items-center rounded-xl bg-blueclubLight font-bold text-navyclub">{m.prenom[0]}{m.nom[0]}</div>
                          )}
                          <div>
                            <p className="mb-0 font-bold text-navyclub">{m.prenom} {m.nom}</p>
                            <p className="mb-0 text-sm text-[#7890aa]">{m.classe} · {m.numero_membre}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button className="rounded-xl bg-skyclub/10 px-3 py-2 text-xs font-bold text-navyclub" onClick={() => copierMessage(m)}>{copie === m.id ? "Copié !" : "Copier message"}</button>
                          <button className="rounded-xl border border-[#dfe7f1] px-3 py-2 text-xs font-bold text-navyclub disabled:opacity-50" disabled={enCours === m.id} onClick={() => envoyerLienActivation(m)}>Renvoyer lien</button>
                          <button className="rounded-xl border border-red-100 px-3 py-2 text-xs font-bold text-red-500 disabled:opacity-50" disabled={enCours === m.id} onClick={() => supprimerMembre(m.id, `${m.prenom} ${m.nom}`)}>Supprimer</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}