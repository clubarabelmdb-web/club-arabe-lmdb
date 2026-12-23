"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import type { Html5QrcodeScanner as Html5QrcodeScannerInstance } from "html5-qrcode";
import { createClient } from "@/lib/supabaseClient";
import { libellesStatutCarte, obtenirStatutCarte } from "@/lib/memberCards";

type Membre = {
  numero_membre: string;
  verification_token: string;
  prenom: string;
  nom: string;
  classe: string;
  annee_scolaire: string;
  statut: string;
  photo_url: string | null;
};

export default function VerificationCarte() {
  const router = useRouter();
  const supabase = createClient();

  const [pret, setPret] = useState(false);
  const [numero, setNumero] = useState("");
  const [resultat, setResultat] = useState<Membre | null | "introuvable">(null);
  const [recherche, setRecherche] = useState(false);
  const [scannerActif, setScannerActif] = useState(false);
  const [erreurScanner, setErreurScanner] = useState<string | null>(null);
  const [erreurRecherche, setErreurRecherche] = useState<string | null>(null);
  const scanTraite = useRef(false);

  useEffect(() => {
    verifierAcces();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function verifierAcces() {
    const { data: session } = await supabase.auth.getUser();
    if (!session.user) {
      router.push("/admin");
      return;
    }
    const { data: admin } = await supabase
      .from("administrateurs")
      .select("id")
      .eq("user_id", session.user.id)
      .maybeSingle();
    if (!admin) {
      router.push("/admin");
      return;
    }
    setPret(true);
  }

  useEffect(() => {
    if (!scannerActif) return;

    let annule = false;
    let scanner: Html5QrcodeScannerInstance | null = null;

    async function demarrerScanner() {
      try {
        const { Html5QrcodeScanner } = await import("html5-qrcode");
        if (annule) return;

        scanner = new Html5QrcodeScanner(
          "lecteur-carte",
          { fps: 10, qrbox: { width: 240, height: 240 }, aspectRatio: 1 },
          false
        );
        scanner.render((texteDecode) => {
          if (scanTraite.current) return;
          scanTraite.current = true;
          setNumero(texteDecode.trim());
          setScannerActif(false);
          void verifierCarteParNumero(texteDecode);
        }, () => {});
      } catch (error) {
        console.error("Impossible de démarrer le scanner QR :", error);
        if (!annule) {
          setErreurScanner("Impossible d'ouvrir la caméra. Vérifie les permissions du navigateur.");
          setScannerActif(false);
        }
      }
    }

    void demarrerScanner();

    return () => {
      annule = true;
      if (scanner) {
        void scanner.clear().catch((error: unknown) => {
          console.error("Impossible d'arrêter proprement le scanner QR :", error);
        });
      }
    };
    // The callback performs a lookup after the first successful scan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scannerActif]);

  async function verifierCarteParNumero(valeur: string) {
    const valeurNormalisee = valeur.trim();
    if (!valeurNormalisee) return;

    setRecherche(true);
    setResultat(null);
    setErreurRecherche(null);

    try {
      let jeton: string | null = null;
      try {
        const url = new URL(valeurNormalisee);
        jeton = url.pathname.match(/^\/verification-membre\/([0-9a-f-]+)\/?$/i)?.[1] ?? null;
      } catch {
        // Saisie manuelle : traiter la valeur comme un numéro de membre.
      }

      const requete = supabase
        .from("membres")
        .select("numero_membre, verification_token, prenom, nom, classe, annee_scolaire, statut, photo_url");
      const { data, error } = jeton
        ? await requete.eq("verification_token", jeton).maybeSingle()
        : await requete.eq("numero_membre", valeurNormalisee.toUpperCase()).maybeSingle();

      if (error) throw error;
      setResultat((data as Membre | null) ?? "introuvable");
    } catch {
      setErreurRecherche("La vérification a échoué. Vérifie ta connexion et réessaie.");
    } finally {
      setRecherche(false);
    }
  }

  function verifierCarte(e: React.FormEvent) {
    e.preventDefault();
    void verifierCarteParNumero(numero);
  }

  const statutResultat =
    resultat && resultat !== "introuvable"
      ? obtenirStatutCarte(resultat.statut, resultat.annee_scolaire)
      : null;

  if (!pret) {
    return (
      <main className="container section">
        <p>Vérification des accès...</p>
      </main>
    );
  }

  return (
    <main>
      <section className="section" style={{ paddingBottom: 24 }}>
        <div className="container" style={{ maxWidth: 560 }}>
          <Link href="/admin/dashboard" style={{ color: "var(--electric)", fontSize: "0.95rem" }}>
            ← Retour au tableau de bord
          </Link>
          <p className="eyebrow-line" style={{ marginTop: 16 }}>
            Espace administrateur
          </p>
          <h1 style={{ fontSize: "1.9rem" }}>Vérifier une carte de membre</h1>
          <p style={{ color: "#335A98" }}>
            Scanne le QR code sécurisé de la carte ou saisis son numéro de membre.
          </p>

          <button
            type="button"
            className={scannerActif ? "btn btn-outline" : "btn btn-primary"}
            onClick={() => {
              setErreurScanner(null);
              scanTraite.current = false;
              setScannerActif((actif) => !actif);
            }}
            style={{ marginBottom: 16 }}
          >
            {scannerActif ? "Arrêter le scanner" : "Ouvrir le scanner"}
          </button>

          {scannerActif && (
            <div
              id="lecteur-carte"
              style={{ maxWidth: 440, marginBottom: 24 }}
              aria-label="Lecteur de QR code"
            />
          )}

          {erreurScanner && (
            <p role="alert" style={{ color: "#007FFF" }}>
              {erreurScanner}
            </p>
          )}

          <p style={{ color: "#335A98", marginBottom: 8 }}>Ou vérifie avec le numéro de membre :</p>
          <form onSubmit={verifierCarte} style={{ display: "flex", gap: 12, marginTop: 8 }}>
            <input
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
              placeholder="CA-LMDB-0001"
              style={{
                flex: 1,
                padding: "11px 14px",
                border: "1.5px solid var(--line)",
                borderRadius: 3,
                fontFamily: "monospace",
                fontSize: "1rem",
              }}
              required
            />
            <button type="submit" className="btn btn-primary" disabled={recherche}>
              {recherche ? "Recherche..." : "Vérifier"}
            </button>
          </form>

          {erreurRecherche && (
            <p role="alert" style={{ color: "#007FFF", marginTop: 16 }}>
              {erreurRecherche}
            </p>
          )}

          {resultat === "introuvable" && (
            <div className="card" style={{ marginTop: 24, borderColor: "#007FFF" }}>
              <p style={{ color: "#007FFF", fontWeight: 600, margin: 0 }}>
                ❌ Carte introuvable
              </p>
              <p style={{ color: "#335A98", margin: "4px 0 0" }}>
                Aucun membre ne correspond à ce numéro. Vérifie l'orthographe ou
                la mise en forme (ex : CA-LMDB-0001).
              </p>
            </div>
          )}

          {resultat && resultat !== "introuvable" && (
            <div
              className="card"
              style={{
                marginTop: 24,
                background: statutResultat === "actif" ? "var(--navy)" : "#0000FF",
                color: "var(--white)",
                borderColor: statutResultat === "actif" ? "var(--navy)" : "#0000FF",
              }}
            >
              <p
                style={{
                  color: statutResultat === "actif" ? "#C3E6F9" : "#007FFF",
                  fontWeight: 700,
                  margin: "0 0 12px",
                }}
              >
                {statutResultat === "actif"
                  ? "✅ CARTE VALIDE — MEMBRE ACTIF"
                  : `⚠️ CARTE NON VALIDE — ${statutResultat ? libellesStatutCarte[statutResultat].toUpperCase() : ""}`}
              </p>

              <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
                {resultat.photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resultat.photo_url}
                    alt={`${resultat.prenom} ${resultat.nom}`}
                    style={{ width: 80, height: 80, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
                  />
                ) : null}
                <div style={{ background: "#fff", padding: 8, display: "inline-block" }}>
                  <QRCodeSVG
                    value={`${window.location.origin}/verification-membre/${resultat.verification_token}`}
                    size={80}
                  />
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700 }}>
                    {resultat.prenom} {resultat.nom}
                  </p>
                  <p style={{ margin: 0, color: "var(--blue-light)" }}>{resultat.classe}</p>
                  <p style={{ margin: "8px 0 0", fontFamily: "monospace" }}>{resultat.numero_membre}</p>
                  <p style={{ margin: "8px 0 0", fontSize: "0.85rem", color: "var(--blue-light)" }}>
                    Année {resultat.annee_scolaire}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}