"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabaseClient";

const anneesScolaires = ["2025-2026", "2026-2027"];

export default function InscriptionForm() {
  const [statut, setStatut] = useState<
    "formulaire" | "envoi" | "envoye" | "envoye_sans_email" | "erreur"
  >("formulaire");
  const [erreur, setErreur] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatut("envoi");
    setErreur("");

    const formData = new FormData(e.currentTarget);
    const supabase = createClient();

    let photoUrl: string | null = null;
    const photoFile = formData.get("photo") as File;

    try {
      if (photoFile && photoFile.size > 0) {
        const chemin = `inscriptions/${Date.now()}-${photoFile.name}`;
        const { error: uploadError } = await supabase.storage
          .from("photos-membres")
          .upload(chemin, photoFile);
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from("photos-membres").getPublicUrl(chemin);
        photoUrl = data.publicUrl;
      }

      const response = await fetch("/api/inscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prenom: formData.get("prenom"),
          nom: formData.get("nom"),
          classe: formData.get("classe"),
          telephone: formData.get("telephone"),
          email: formData.get("email"),
          annee_scolaire: formData.get("annee_scolaire"),
          photo_url: photoUrl,
          photo_public: Boolean(photoUrl) && formData.get("photo_public") === "on",
        }),
      });
      const resultat: unknown = await response.json();
      if (!resultat || typeof resultat !== "object") {
        throw new Error("Réponse invalide du serveur.");
      }
      const donnees = resultat as { confirmationEnvoyee?: unknown; error?: unknown };
      if (!response.ok) {
        throw new Error(
          typeof donnees.error === "string"
            ? donnees.error
            : "Impossible d’enregistrer ta demande. Réessaie."
        );
      }
      setStatut(donnees.confirmationEnvoyee === true ? "envoye" : "envoye_sans_email");
    } catch (err: unknown) {
      setErreur(
        err instanceof Error ? err.message : "Une erreur est survenue. Réessaie."
      );
      setStatut("erreur");
    }
  }

  if (statut === "envoye" || statut === "envoye_sans_email") {
    return (
      <div className="rounded-2xl border border-electric/20 bg-blueclubLight/50 p-7">
        <div className="mb-5 grid h-12 w-12 place-items-center rounded-full bg-electric text-xl text-white">✓</div>
        <h2 className="text-[1.3rem] text-navyclub">
          {statut === "envoye" ? "Demande envoyée !" : "Demande enregistrée"}
        </h2>
        <p className="text-[#335A98]">
          Ta demande d’inscription est en attente de validation par l’administration du club.
        </p>
        <p className="mb-0 text-[#335A98]">
          {statut === "envoye"
            ? "Un e-mail de confirmation vient de t’être envoyé."
            : "L’e-mail de confirmation n’a pas pu être envoyé. Le club pourra quand même traiter ta demande ; contacte le bureau si tu as besoin d’aide."}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="prenom" className="mb-2 block text-sm font-semibold text-navyclub">Prénom</label>
          <input id="prenom" name="prenom" required className="h-[52px] w-full rounded-xl border border-blueclubLight px-4 text-navyclub outline-none transition focus:border-electric focus:ring-4 focus:ring-electric/10" />
        </div>
        <div>
          <label htmlFor="nom" className="mb-2 block text-sm font-semibold text-navyclub">Nom</label>
          <input id="nom" name="nom" required className="h-[52px] w-full rounded-xl border border-blueclubLight px-4 text-navyclub outline-none transition focus:border-electric focus:ring-4 focus:ring-electric/10" />
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="classe" className="mb-2 block text-sm font-semibold text-navyclub">Classe</label>
          <input id="classe" name="classe" placeholder="ex : Terminale S2" required className="h-[52px] w-full rounded-xl border border-blueclubLight px-4 text-navyclub outline-none transition placeholder:text-[#335A98]/50 focus:border-electric focus:ring-4 focus:ring-electric/10" />
        </div>
        <div>
          <label htmlFor="annee_scolaire" className="mb-2 block text-sm font-semibold text-navyclub">Année scolaire</label>
          <select id="annee_scolaire" name="annee_scolaire" required defaultValue="" className="h-[52px] w-full rounded-xl border border-blueclubLight bg-white px-4 text-navyclub outline-none transition focus:border-electric focus:ring-4 focus:ring-electric/10">
            <option value="" disabled>
              Choisir...
            </option>
            {anneesScolaires.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="telephone" className="mb-2 block text-sm font-semibold text-navyclub">Numéro de téléphone</label>
          <input id="telephone" name="telephone" type="tel" required className="h-[52px] w-full rounded-xl border border-blueclubLight px-4 text-navyclub outline-none transition focus:border-electric focus:ring-4 focus:ring-electric/10" />
        </div>
        <div>
          <label htmlFor="email" className="mb-2 block text-sm font-semibold text-navyclub">Adresse e-mail</label>
          <input id="email" name="email" type="email" required className="h-[52px] w-full rounded-xl border border-blueclubLight px-4 text-navyclub outline-none transition focus:border-electric focus:ring-4 focus:ring-electric/10" />
        </div>
      </div>

      <div>
        <label htmlFor="photo" className="mb-2 block text-sm font-semibold text-navyclub">Photo de profil (facultatif)</label>
        <input id="photo" name="photo" type="file" accept="image/*" className="block w-full rounded-xl border border-dashed border-blueclubLight px-4 py-3 text-sm text-[#335A98] file:mr-4 file:rounded-lg file:border-0 file:bg-blueclubLight file:px-4 file:py-2 file:font-semibold file:text-navyclub" />
      </div>

      <label className="flex items-start gap-3 text-sm leading-6 text-[#335A98]">
        <input
          name="photo_public"
          type="checkbox"
          className="mt-1 h-4 w-4 shrink-0 accent-electric"
        />
        <span>
          J’autorise l’affichage de ma photo sur la page publique de vérification de ma carte.
          Sans cette autorisation, elle reste visible uniquement sur ma carte personnelle.
        </span>
      </label>

      {statut === "erreur" && (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{erreur}</p>
      )}

      <button type="submit" className="flex h-[52px] w-full items-center justify-center rounded-xl bg-electric px-6 text-sm font-bold text-white shadow-[0_12px_30px_rgba(0,127,255,0.18)] transition hover:-translate-y-0.5 hover:bg-navyclub disabled:opacity-60" disabled={statut === "envoi"}>
        {statut === "envoi" ? "Envoi en cours..." : "Envoyer ma demande"}
      </button>
    </form>
  );
}
