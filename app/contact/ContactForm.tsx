"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabaseClient";

export default function ContactForm() {
  const [statut, setStatut] = useState<"formulaire" | "envoi" | "envoye" | "erreur">("formulaire");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatut("envoi");
    const formData = new FormData(e.currentTarget);
    const supabase = createClient();

    const { error } = await supabase.from("messages_contact").insert({
      nom: formData.get("nom"),
      email: formData.get("email"),
      sujet: formData.get("sujet"),
      contenu: formData.get("contenu"),
    });

    setStatut(error ? "erreur" : "envoye");
  }

  if (statut === "envoye") {
    return (
      <div className="rounded-2xl border border-electric/30 bg-blueclubLight/45 p-6">
        <p className="mb-0 text-[#335A98]">
          Merci, ton message a bien été envoyé au Club Arabe. Nous te répondrons
          rapidement.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="nom" className="mb-2 block text-sm font-semibold text-navyclub">Nom</label>
          <input id="nom" name="nom" required className="w-full rounded-xl border border-blueclubLight px-4 py-3 text-navyclub outline-none transition focus:border-electric focus:ring-4 focus:ring-electric/10" />
        </div>
        <div>
          <label htmlFor="email" className="mb-2 block text-sm font-semibold text-navyclub">E-mail</label>
          <input id="email" name="email" type="email" required className="w-full rounded-xl border border-blueclubLight px-4 py-3 text-navyclub outline-none transition focus:border-electric focus:ring-4 focus:ring-electric/10" />
        </div>
      </div>
      <div className="mt-5">
        <label htmlFor="sujet" className="mb-2 block text-sm font-semibold text-navyclub">Sujet</label>
        <input id="sujet" name="sujet" className="w-full rounded-xl border border-blueclubLight px-4 py-3 text-navyclub outline-none transition focus:border-electric focus:ring-4 focus:ring-electric/10" />
      </div>
      <div className="mt-5">
        <label htmlFor="contenu" className="mb-2 block text-sm font-semibold text-navyclub">Message</label>
        <textarea id="contenu" name="contenu" rows={6} required className="w-full resize-y rounded-xl border border-blueclubLight px-4 py-3 text-navyclub outline-none transition focus:border-electric focus:ring-4 focus:ring-electric/10" />
      </div>
      {statut === "erreur" && (
        <p className="mb-4 mt-4 text-electric">
          Une erreur est survenue. Réessaie.
        </p>
      )}
      <button type="submit" className="mt-5 inline-flex min-h-12 items-center justify-center rounded-full bg-electric px-6 py-3 text-sm font-semibold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-navyclub disabled:cursor-not-allowed disabled:opacity-60" disabled={statut === "envoi"}>
        {statut === "envoi" ? "Envoi..." : "Envoyer le message"}
      </button>
    </form>
  );
}
