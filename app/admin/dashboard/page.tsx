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
      <main className="container section">
        <p>Vérification des accès...</p>
      </main>
    );
  }

  const enAttente = inscriptions.filter((i) => i.statut === "en_attente");

  return (
    <main>
      <section className="section" style={{ paddingBottom: 24 }}>
        <div className="container">
          <p className="eyebrow-line">Espace administrateur</p>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
            <h1 style={{ fontSize: "1.9rem", margin: 0 }}>Tableau de bord</h1>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link href="/admin/verification" className="btn btn-outline">
                🪪 Vérifier une carte
              </Link>
              <Link href="/admin/assistant" className="btn btn-outline">
                🤖 Assistant IA
              </Link>
              <Link href="/admin/galerie" className="btn btn-outline">
                📸 Gérer la galerie
              </Link>
              <Link href="/admin/paiements" className="btn btn-outline">
                💰 Paiements
              </Link>
              <Link href="/admin/infos-paiement" className="btn btn-outline">
                📲 Infos Wave/OM
              </Link>
              <Link href="/admin/notifications" className="btn btn-outline">
                🔔 Notifications
              </Link>
              <Link href="/admin/actualites" className="btn btn-outline">
                📰 Actualités
              </Link>
              <Link href="/admin/activites" className="btn btn-outline">
                📅 Activités
              </Link>
              <Link href="/admin/bureau" className="btn btn-outline">
                👥 Bureau
              </Link>
              {superAdmin && (
                <Link href="/admin/administrateurs" className="btn btn-outline">
                  🔐 Administrateurs
                </Link>
              )}
            </div>
          </div>

          <div className="grid-4" style={{ marginTop: 24 }}>
            <div className="card">
              <p style={{ fontSize: "2rem", color: "var(--navy)", margin: 0 }}>
                {membres.length}
              </p>
              <p style={{ color: "#335A98", margin: 0 }}>Membres</p>
            </div>
            <div className="card">
              <p style={{ fontSize: "2rem", color: "var(--sky)", margin: 0 }}>{enAttente.length}</p>
              <p style={{ color: "#335A98", margin: 0 }}>Demandes en attente</p>
            </div>
          </div>
        </div>
      </section>

      <section className="container">
        {notice && (
          <p role="status" style={{ color: "var(--navy)", marginTop: 16 }}>
            {notice}
          </p>
        )}
        <div style={{ display: "flex", gap: 8, borderBottom: "1px solid var(--line)" }}>
          {(["demandes", "membres"] as const).map((o) => (
            <button
              key={o}
              onClick={() => setOnglet(o)}
              className="btn"
              style={{
                borderRadius: 0,
                background: "transparent",
                borderBottom: onglet === o ? "3px solid var(--electric)" : "3px solid transparent",
                color: onglet === o ? "var(--navy)" : "#335A98",
                padding: "10px 4px",
                marginRight: 24,
              }}
            >
              {o === "demandes" ? `Demandes (${enAttente.length})` : `Membres (${membres.length})`}
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="container">
          {onglet === "demandes" ? (
            enAttente.length === 0 ? (
              <p style={{ color: "#335A98" }}>Aucune demande en attente.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {enAttente.map((i) => (
                  <div key={i.id} className="card" style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
                    <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                      {i.photo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={i.photo_url}
                          alt={`${i.prenom} ${i.nom}`}
                          style={{ width: 52, height: 52, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
                        />
                      ) : (
                        <div
                          style={{
                            width: 52,
                            height: 52,
                            borderRadius: "50%",
                            background: "var(--blue-light)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 700,
                            color: "var(--navy)",
                            flexShrink: 0,
                          }}
                        >
                          {i.prenom[0]}
                          {i.nom[0]}
                        </div>
                      )}
                      <div>
                        <p style={{ fontWeight: 600, margin: 0 }}>
                          {i.prenom} {i.nom}
                        </p>
                        <p style={{ color: "#335A98", margin: 0 }}>
                          {i.classe} · {i.annee_scolaire} · {i.telephone} · {i.email}
                        </p>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 10 }}>
                      <button
                        className="btn btn-primary"
                        disabled={enCours === i.id}
                        onClick={() => valider(i.id)}
                      >
                        ✅ Valider
                      </button>
                      <button
                        className="btn btn-outline"
                        disabled={enCours === i.id}
                        onClick={() => refuser(i.id)}
                      >
                        ❌ Refuser
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : membres.length === 0 ? (
            <p style={{ color: "#335A98" }}>Aucun membre pour le moment.</p>
          ) : (
            <>
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
                <button className="btn btn-outline" onClick={exporterCSV}>
                  ⬇️ Exporter en CSV
                </button>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {membres.map((m) => (
                <div key={m.id} className="card" style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
                  <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                    {m.photo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={m.photo_url}
                        alt={`${m.prenom} ${m.nom}`}
                        style={{ width: 52, height: 52, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 52,
                          height: 52,
                          borderRadius: "50%",
                          background: "var(--blue-light)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 700,
                          color: "var(--navy)",
                          flexShrink: 0,
                        }}
                      >
                        {m.prenom[0]}
                        {m.nom[0]}
                      </div>
                    )}
                    <div>
                      <p style={{ fontWeight: 600, margin: 0 }}>
                        {m.prenom} {m.nom}
                      </p>
                      <p style={{ color: "#335A98", margin: 0 }}>
                        {m.classe} · {m.annee_scolaire}
                      </p>
                      <p style={{ color: "#335A98", margin: 0 }}>
                        📞 {m.telephone} · ✉️ {m.email}
                      </p>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <p style={{ fontFamily: "monospace", color: "var(--electric)", fontWeight: 600, margin: 0 }}>
                      {m.numero_membre}
                    </p>
                    <button
                      className="btn btn-sky"
                      onClick={() => copierMessage(m)}
                    >
                      {copie === m.id ? "✅ Copié !" : "📋 Copier le message"}
                    </button>
                    <button
                      className="btn btn-outline"
                      disabled={enCours === m.id}
                      onClick={() => envoyerLienActivation(m)}
                    >
                      {enCours === m.id ? "Envoi..." : "✉️ Renvoyer le lien"}
                    </button>
                    <button
                      className="btn btn-outline"
                      disabled={enCours === m.id}
                      onClick={() => supprimerMembre(m.id, `${m.prenom} ${m.nom}`)}
                    >
                      🗑️ Supprimer
                    </button>
                  </div>
                </div>
              ))}
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}