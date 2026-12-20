"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabaseClient";

export default function DefinirMotDePasse() {
  const router = useRouter();
  const supabase = createClient();

  const [pret, setPret] = useState(false);
  const [sessionValide, setSessionValide] = useState(false);
  const [motDePasse, setMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [motDePasseVisible, setMotDePasseVisible] = useState(false);
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [erreur, setErreur] = useState("");
  const [enCours, setEnCours] = useState(false);
  const [verificationEnCours, setVerificationEnCours] = useState(false);
  const [succes, setSucces] = useState(false);
  const [destinationAdmin, setDestinationAdmin] = useState(false);
  const [tokenHash, setTokenHash] = useState("");
  const [typeLien, setTypeLien] = useState<"invite" | "recovery" | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setDestinationAdmin(params.get("destination") === "admin");
    const token = params.get("token_hash");
    const type = params.get("type");
    if (token && (type === "invite" || type === "recovery")) {
      setTokenHash(token);
      setTypeLien(type);
      setPret(true);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSessionValide(!!data.session);
      setPret(true);
    });
  }, []);

  async function activerCompte() {
    if (!tokenHash || !typeLien) return;

    setVerificationEnCours(true);
    setErreur("");
    const { data, error: verificationErreur } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: typeLien,
    });
    setVerificationEnCours(false);

    if (verificationErreur || !data.session) {
      setErreur(
        "Ce lien est invalide ou a expiré. Demande à l’administration de t’envoyer un nouveau lien."
      );
      return;
    }

    const url = new URL(window.location.href);
    url.searchParams.delete("token_hash");
    url.searchParams.delete("type");
    window.history.replaceState({}, "", url);
    setTokenHash("");
    setTypeLien(null);
    setSessionValide(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErreur("");

    if (motDePasse.length < 6) {
      setErreur("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (motDePasse !== confirmation) {
      setErreur("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setEnCours(true);
    const { error } = await supabase.auth.updateUser({ password: motDePasse });
    setEnCours(false);

    if (error) {
      setErreur(error.message);
      return;
    }

    setSucces(true);
    setTimeout(() => router.push(destinationAdmin ? "/admin/dashboard" : "/membre"), 2000);
  }

  if (!pret) {
    return (
      <main className="container section">
        <p>Chargement...</p>
      </main>
    );
  }

  if (!sessionValide && tokenHash && typeLien) {
    return (
      <main className="container section" style={{ maxWidth: 480 }}>
        <p className="eyebrow-line">Espace membre</p>
        <h1 style={{ fontSize: "1.7rem" }}>Active ton espace membre</h1>
        <p style={{ color: "#335A98" }}>
          Clique ci-dessous pour confirmer ton adresse e-mail et choisir ton mot de passe.
        </p>
        {erreur && <p role="alert" style={{ color: "#007FFF" }}>{erreur}</p>}
        <button
          type="button"
          className="btn btn-primary"
          disabled={verificationEnCours}
          onClick={activerCompte}
        >
          {verificationEnCours ? "Activation..." : "Activer mon espace membre"}
        </button>
      </main>
    );
  }

  if (!sessionValide) {
    return (
      <main className="container section" style={{ maxWidth: 480 }}>
        <p className="eyebrow-line">Espace membre</p>
        <h1 style={{ fontSize: "1.7rem" }}>Lien invalide ou expiré</h1>
        <p style={{ color: "#335A98" }}>
          Ce lien n'est plus valide. Demande à l'administration du club de te
          renvoyer une invitation, ou connecte-toi si tu as déjà défini ton mot
          de passe.
        </p>
      </main>
    );
  }

  if (succes) {
    return (
      <main className="container section" style={{ maxWidth: 480 }}>
        <div className="card" style={{ borderColor: "var(--electric)", background: "var(--blue-light)" }}>
          <p style={{ color: "#335A98" }}>
            Mot de passe défini avec succès ! Redirection vers ton espace
            {destinationAdmin ? " administrateur..." : " membre..."}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main>
      <section className="section" style={{ maxWidth: 420, margin: "0 auto" }}>
        <div className="container">
          <p className="eyebrow-line">
            {destinationAdmin ? "Espace administrateur" : "Espace membre"}
          </p>
          <h1 style={{ fontSize: "1.7rem" }}>Choisis ton mot de passe</h1>
          <p style={{ color: "#335A98" }}>
            Bienvenue au Club Arabe ! Choisis un mot de passe pour accéder à ton
            espace {destinationAdmin ? "administrateur" : "membre"}.
          </p>
          <form onSubmit={handleSubmit}>
            <div className="field">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label htmlFor="motDePasse">Mot de passe</label>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ padding: "4px 10px", fontSize: "0.85rem" }}
                  aria-pressed={motDePasseVisible}
                  onClick={() => setMotDePasseVisible((visible) => !visible)}
                >
                  {motDePasseVisible ? "Masquer" : "Afficher"}
                </button>
              </div>
              <input
                id="motDePasse"
                type={motDePasseVisible ? "text" : "password"}
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
                required
                minLength={6}
              />
            </div>
            <div className="field">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label htmlFor="confirmation">Confirmer le mot de passe</label>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ padding: "4px 10px", fontSize: "0.85rem" }}
                  aria-pressed={confirmationVisible}
                  onClick={() => setConfirmationVisible((visible) => !visible)}
                >
                  {confirmationVisible ? "Masquer" : "Afficher"}
                </button>
              </div>
              <input
                id="confirmation"
                type={confirmationVisible ? "text" : "password"}
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                required
                minLength={6}
              />
            </div>
            {erreur && <p style={{ color: "#007FFF", marginBottom: 16 }}>{erreur}</p>}
            <button type="submit" className="btn btn-primary" disabled={enCours}>
              {enCours ? "Enregistrement..." : "Valider mon mot de passe"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}