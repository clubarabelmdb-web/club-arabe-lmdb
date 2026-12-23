"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import MemberCard from "@/components/MemberCard";
import { createClient } from "@/lib/supabaseClient";
import { libellesStatutCarte, obtenirStatutCarte, type DonneesCarteMembre } from "@/lib/memberCards";

type Statistiques = {
  total: number;
  actifs: number;
  en_attente: number;
  suspendus: number;
  expires: number;
};

const statistiquesVides: Statistiques = {
  total: 0,
  actifs: 0,
  en_attente: 0,
  suspendus: 0,
  expires: 0,
};

export default function GestionCartes() {
  const supabase = useMemo(() => createClient(), []);
  const [membres, setMembres] = useState<DonneesCarteMembre[]>([]);
  const [statistiques, setStatistiques] = useState(statistiquesVides);
  const [selection, setSelection] = useState<DonneesCarteMembre | null>(null);
  const [recherche, setRecherche] = useState("");
  const [chargement, setChargement] = useState(true);
  const [enCours, setEnCours] = useState("");
  const [erreur, setErreur] = useState("");

  const charger = useCallback(async () => {
    setErreur("");
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      setErreur("Ta session a expiré. Reconnecte-toi.");
      setChargement(false);
      return;
    }

    try {
      const response = await fetch("/api/admin/cartes", {
        headers: { Authorization: `Bearer ${sessionData.session.access_token}` },
        cache: "no-store",
      });
      const result: unknown = await response.json();
      if (!result || typeof result !== "object") throw new Error("Réponse invalide du serveur.");
      const body = result as { membres?: DonneesCarteMembre[]; statistiques?: Statistiques; error?: string };
      if (!response.ok || !Array.isArray(body.membres) || !body.statistiques) {
        throw new Error(body.error || "Impossible de charger les cartes de membres.");
      }
      setMembres(body.membres);
      setStatistiques(body.statistiques);
      setSelection((selected) => body.membres?.find((membre) => membre.id === selected?.id) ?? null);
    } catch (loadError) {
      setErreur(loadError instanceof Error ? loadError.message : "Le chargement a échoué.");
    } finally {
      setChargement(false);
    }
  }, [supabase]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const membresFiltres = useMemo(() => {
    const terme = recherche.trim().toLocaleLowerCase("fr");
    if (!terme) return membres;
    return membres.filter((membre) =>
      `${membre.prenom} ${membre.nom} ${membre.numero_membre}`.toLocaleLowerCase("fr").includes(terme)
    );
  }, [membres, recherche]);

  async function modifierStatut(membre: DonneesCarteMembre) {
    const statut = membre.statut === "suspendu" ? "actif" : "suspendu";
    setEnCours(membre.id);
    setErreur("");
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) throw new Error("Ta session a expiré. Reconnecte-toi.");
      const response = await fetch("/api/admin/cartes", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionData.session.access_token}`,
        },
        body: JSON.stringify({ membreId: membre.id, statut }),
      });
      const result: unknown = await response.json();
      if (!result || typeof result !== "object") throw new Error("Réponse invalide du serveur.");
      const body = result as { error?: string };
      if (!response.ok) throw new Error(body.error || "La modification du statut a échoué.");
      await charger();
    } catch (statusError) {
      setErreur(statusError instanceof Error ? statusError.message : "La modification a échoué.");
    } finally {
      setEnCours("");
    }
  }

  return (
    <main className="min-h-screen bg-[#F5FAFE] px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[#0759C7]">Espace administrateur</p>
            <h1 className="mb-1 font-display text-3xl font-bold text-[#073477]">Gestion des cartes membres</h1>
            <p className="mb-0 text-sm text-[#526b88]">Recherche, statut, consultation et réédition des cartes officielles.</p>
          </div>
          <Link href="/admin/verification" className="rounded-full border border-[#0759C7]/20 bg-white px-4 py-2.5 text-sm font-bold text-[#073477] no-underline hover:bg-[#F1FAFE]">
            Scanner une carte
          </Link>
        </div>

        {erreur && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700">{erreur}</p>}

        <section aria-label="Statistiques des cartes" className="mb-7 grid grid-cols-2 gap-3 md:grid-cols-5">
          {[
            ["Cartes délivrées", statistiques.total],
            ["Membres actifs", statistiques.actifs],
            ["Inscriptions en attente", statistiques.en_attente],
            ["Membres suspendus", statistiques.suspendus],
            ["Cartes expirées", statistiques.expires],
          ].map(([label, nombre]) => (
            <article key={label} className="rounded-2xl border border-[#0759C7]/10 bg-white p-4 shadow-sm">
              <p className="mb-1 text-xs font-semibold text-[#526b88]">{label}</p>
              <p className="mb-0 font-display text-2xl font-bold text-[#073477]">{chargement ? "…" : nombre}</p>
            </article>
          ))}
        </section>

        <div className="grid gap-6 lg:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.5fr)]">
          <section className="rounded-2xl border border-[#0759C7]/10 bg-white p-4 shadow-sm sm:p-5">
            <label htmlFor="recherche-cartes" className="mb-2 block text-sm font-bold text-[#073477]">Rechercher un membre</label>
            <input
              id="recherche-cartes"
              type="search"
              value={recherche}
              onChange={(event) => setRecherche(event.target.value)}
              placeholder="Prénom, nom ou numéro"
              className="mb-4 h-11 w-full rounded-xl border border-[#d6e5f3] px-3 text-sm text-[#073477] outline-none focus:border-[#0759C7] focus:ring-4 focus:ring-[#0759C7]/10"
            />
            {chargement ? <p role="status" className="text-sm text-[#526b88]">Chargement des membres…</p> : membresFiltres.length === 0 ? (
              <p className="text-sm text-[#526b88]">Aucun membre ne correspond à la recherche.</p>
            ) : (
              <ul className="max-h-[65vh] space-y-2 overflow-y-auto p-0">
                {membresFiltres.map((membre) => {
                  const statutCarte = obtenirStatutCarte(membre.statut, membre.annee_scolaire);
                  return (
                    <li key={membre.id} className="list-none">
                      <button
                        type="button"
                        onClick={() => setSelection(membre)}
                        className={`w-full rounded-xl border p-3 text-left transition ${selection?.id === membre.id ? "border-[#0759C7] bg-[#F1FAFE]" : "border-[#e8eef5] hover:bg-[#F8FBFE]"}`}
                      >
                        <span className="block font-bold text-[#073477]">{membre.prenom} {membre.nom}</span>
                        <span className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[#526b88]">
                          <span className="font-mono">{membre.numero_membre}</span>
                          <span>{libellesStatutCarte[statutCarte]}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="min-w-0 rounded-2xl border border-[#0759C7]/10 bg-white p-4 shadow-sm sm:p-6">
            {selection ? (
              <>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="mb-1 font-display text-xl font-bold text-[#073477]">{selection.prenom} {selection.nom}</h2>
                    <p className="mb-0 font-mono text-sm text-[#0759C7]">{selection.numero_membre}</p>
                  </div>
                  <button
                    type="button"
                    disabled={enCours === selection.id || obtenirStatutCarte(selection.statut, selection.annee_scolaire) === "expire"}
                    onClick={() => void modifierStatut(selection)}
                    className="rounded-full border border-[#0759C7]/20 px-4 py-2 text-sm font-bold text-[#073477] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {enCours === selection.id ? "Mise à jour…" : selection.statut === "suspendu" ? "Réactiver le membre" : "Suspendre le membre"}
                  </button>
                </div>
                <MemberCard
                  membre={selection}
                  statutCarte={obtenirStatutCarte(selection.statut, selection.annee_scolaire)}
                />
              </>
            ) : (
              <div className="grid min-h-64 place-items-center text-center text-sm text-[#526b88]">
                Sélectionne un membre pour consulter ou rééditer sa carte.
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
