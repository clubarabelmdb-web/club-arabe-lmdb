"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { libellesStatutCarte, type MembreVerifie } from "@/lib/memberCards";

export default function VerificationMembre({ token }: { token: string }) {
  const [membre, setMembre] = useState<MembreVerifie | null>(null);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    let annule = false;
    async function charger() {
      try {
        const response = await fetch(`/api/verification-membre/${encodeURIComponent(token)}`, {
          cache: "no-store",
        });
        const result: unknown = await response.json();
        if (!result || typeof result !== "object") throw new Error("Réponse invalide.");
        const body = result as { membre?: MembreVerifie; error?: string };
        if (!response.ok || !body.membre) {
          throw new Error(body.error || "Cette carte n’a pas pu être vérifiée.");
        }
        if (!annule) setMembre(body.membre);
      } catch (error) {
        if (!annule) {
          setErreur(error instanceof Error ? error.message : "La vérification a échoué.");
        }
      }
    }
    void charger();
    return () => {
      annule = true;
    };
  }, [token]);

  return (
    <main className="min-h-screen bg-[linear-gradient(145deg,#F1FAFE,#FFFFFF_55%,#E8F7FD)] px-4 py-12">
      <section className="mx-auto max-w-xl rounded-3xl border border-[#0759C7]/10 bg-white p-6 shadow-[0_20px_60px_rgba(7,52,119,0.12)] sm:p-9">
        <header className="mb-7 flex items-center gap-4 border-b border-[#0759C7]/10 pb-5">
          <Image src="/images/logo.png" alt="Logo original du Club Arabe" width={72} height={72} className="h-[72px] w-[72px] rounded-full object-contain" />
          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-[#0759C7]">Club Arabe</p>
            <h1 className="mb-0 font-display text-xl font-bold text-[#073477]">Vérification de carte</h1>
            <p className="mb-0 text-sm text-[#526b88]">Lycée Maba Diakhou Ba · Nioro du Rip</p>
          </div>
        </header>

        {erreur ? (
          <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-red-700">{erreur}</p>
        ) : !membre ? (
          <p role="status" className="text-[#526b88]">Vérification sécurisée en cours…</p>
        ) : (
          <>
            <div className={`mb-6 rounded-2xl px-4 py-3 text-sm font-bold ${membre.valide ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
              {membre.valide ? "Carte valide — membre actif" : `Carte non valide — ${libellesStatutCarte[membre.statut]}`}
            </div>
            <div className="flex items-center gap-4">
              {membre.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={membre.photo_url} alt={`${membre.prenom} ${membre.nom}`} className="h-20 w-20 rounded-2xl object-cover" />
              ) : null}
              <div>
                <h2 className="mb-1 font-display text-2xl font-bold text-[#073477]">{membre.prenom} {membre.nom}</h2>
                <p className="mb-1 font-mono font-semibold text-[#0759C7]">{membre.numero_membre}</p>
                <p className="mb-0 text-sm text-[#526b88]">{membre.classe} · Année {membre.annee_scolaire}</p>
              </div>
            </div>
          </>
        )}

        <p dir="rtl" lang="ar" className="mb-0 mt-8 text-center font-display text-xl text-[#0759C7]">الوحدة هي القوة</p>
      </section>
    </main>
  );
}
