"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabaseClient";

export default function AdminLogin() {
  const router = useRouter();
  const [modeRecuperation, setModeRecuperation] = useState(false);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [chargement, setChargement] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setChargement(true);
    setErreur("");
    setMessage("");
    const formData = new FormData(e.currentTarget);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: formData.get("password") as string,
    });

    if (error || !data.user) {
      setErreur("E-mail ou mot de passe incorrect.");
      setChargement(false);
      return;
    }

    const { data: admin } = await supabase
      .from("administrateurs")
      .select("id")
      .eq("user_id", data.user.id)
      .maybeSingle();

    if (!admin) {
      setErreur("Ce compte n'a pas les droits administrateur.");
      await supabase.auth.signOut();
      setChargement(false);
      return;
    }
    router.push("/admin/dashboard");
  }

  async function handleRecovery(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setChargement(true);
    setErreur("");
    setMessage("");
    const supabase = createClient();
    const redirectTo = new URL(
      "/membre/definir-mot-de-passe?destination=admin",
      window.location.origin
    ).toString();
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    setChargement(false);
    if (error) {
      setErreur(error.message);
      return;
    }
    setMessage(
      "Si un compte est associé à cette adresse, un e-mail de récupération a été envoyé."
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#07162f] text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_22%,rgba(0,191,253,0.18),transparent_28%),radial-gradient(circle_at_82%_78%,rgba(0,127,255,0.16),transparent_30%)]" />
      <div className="relative grid min-h-screen lg:grid-cols-[1.15fr_0.85fr]">
        <section className="hidden flex-col justify-between border-r border-white/10 p-12 lg:flex xl:p-16">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl border border-skyclub/40 bg-skyclub/10 text-xl font-bold">A</div>
            <div>
              <p className="m-0 font-display text-lg font-bold">Club Arabe</p>
              <p className="-mt-1 mb-0 text-xs uppercase tracking-[0.18em] text-white/50">Administration LMDB</p>
            </div>
          </div>
          <div className="max-w-xl">
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.22em] text-skyclub">Centre de gestion</p>
            <h1 className="mb-6 font-display text-6xl leading-[1.02] text-white">Pilotez chaque initiative du club.</h1>
            <p className="max-w-lg text-lg leading-8 text-white/65">
              Membres, inscriptions, paiements, activités et communications réunis dans une interface claire.
            </p>
          </div>
          <p className="mb-0 text-sm text-white/40">Club Arabe · Lycée Maba Diakhou Ba</p>
        </section>

        <section className="flex items-center justify-center px-6 py-12">
          <div className="w-full max-w-md rounded-[28px] border border-white/10 bg-white/[0.07] p-7 shadow-2xl backdrop-blur-xl sm:p-9">
            <div className="mb-8">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-skyclub">Accès sécurisé</p>
              <h2 className="font-display text-3xl text-white">
                {modeRecuperation ? "Récupération" : "Connexion"}
              </h2>
            </div>

            <form onSubmit={modeRecuperation ? handleRecovery : handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-semibold text-white/75">Adresse e-mail</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-[52px] w-full rounded-xl border border-white/10 bg-white/[0.07] px-4 text-white outline-none transition placeholder:text-white/30 focus:border-skyclub/70 focus:ring-4 focus:ring-skyclub/10"
                  placeholder="admin@club-arabe.fr"
                />
              </div>
              {!modeRecuperation && (
                <div>
                  <label htmlFor="password" className="mb-2 block text-sm font-semibold text-white/75">Mot de passe</label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    className="h-[52px] w-full rounded-xl border border-white/10 bg-white/[0.07] px-4 text-white outline-none transition focus:border-skyclub/70 focus:ring-4 focus:ring-skyclub/10"
                  />
                </div>
              )}
              {erreur && <p className="rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-200">{erreur}</p>}
              {message && <p role="status" className="rounded-xl border border-skyclub/20 bg-skyclub/10 px-4 py-3 text-sm text-sky-100">{message}</p>}
              <button
                type="submit"
                disabled={chargement}
                className="flex h-[52px] w-full items-center justify-center rounded-xl bg-skyclub text-sm font-bold text-navyclub shadow-[0_16px_40px_rgba(0,191,253,0.18)] transition hover:-translate-y-0.5 hover:bg-white disabled:opacity-60"
              >
                {chargement ? "Connexion..." : modeRecuperation ? "Envoyer le lien" : "Accéder au tableau de bord"}
              </button>
            </form>

            <button
              type="button"
              className="mt-5 w-full text-center text-sm text-white/55 transition hover:text-skyclub"
              onClick={() => {
                setModeRecuperation((mode) => !mode);
                setErreur("");
                setMessage("");
              }}
            >
              {modeRecuperation ? "Retour à la connexion" : "Mot de passe oublié ?"}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
