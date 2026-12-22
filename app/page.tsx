import Link from "next/link";
import Image from "next/image";
import GeometricPattern from "@/components/GeometricPattern";
import { createClient } from "@/lib/supabaseClient";

export const revalidate = 60;

async function getDerniereActualite() {
  try {
    const supabase = createClient();
    const { data } = await supabase
      .from("actualites")
      .select("titre, description, publie_le")
      .order("publie_le", { ascending: false })
      .limit(3);
    return data ?? [];
  } catch {
    return [];
  }
}

export default async function Accueil() {
  const actualites = await getDerniereActualite();

  return (
    <main>
      <section className="relative overflow-hidden bg-[linear-gradient(115deg,#FFFFFF_0%,#FFFFFF_62%,#C3E6F9_100%)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 select-none overflow-hidden"
        >
          <span className="motion-safe:animate-glyph-float absolute left-[7%] top-[12%] font-display text-6xl text-electric/[0.07] motion-reduce:animate-none">ا</span>
          <span className="motion-safe:animate-glyph-drift absolute left-[42%] top-[8%] font-display text-7xl text-skyclub/[0.10] [animation-delay:-4s] motion-reduce:animate-none">ب</span>
          <span className="motion-safe:animate-glyph-float absolute left-[55%] top-[62%] font-display text-8xl text-electric/[0.08] [animation-delay:-2s] motion-reduce:animate-none">ت</span>
          <span className="motion-safe:animate-glyph-drift absolute left-[76%] top-[15%] font-display text-6xl text-navyclub/[0.06] [animation-delay:-7s] motion-reduce:animate-none">ث</span>
          <span className="motion-safe:animate-glyph-float absolute left-[88%] top-[48%] font-display text-8xl text-skyclub/[0.12] [animation-delay:-5s] motion-reduce:animate-none">ج</span>
          <span className="motion-safe:animate-glyph-drift absolute left-[20%] top-[70%] font-display text-7xl text-electric/[0.07] [animation-delay:-8s] motion-reduce:animate-none">ح</span>
          <span className="motion-safe:animate-glyph-float absolute left-[65%] top-[82%] font-display text-6xl text-navyclub/[0.06] [animation-delay:-6s] motion-reduce:animate-none">خ</span>
          <span className="motion-safe:animate-glyph-drift absolute left-[94%] top-[8%] font-display text-7xl text-electric/[0.08] [animation-delay:-3s] motion-reduce:animate-none">د</span>
          <span className="motion-safe:animate-glyph-float absolute left-[34%] top-[40%] font-display text-5xl text-skyclub/[0.08] [animation-delay:-1s] motion-reduce:animate-none">ر</span>
          <span className="motion-safe:animate-glyph-drift absolute left-[5%] top-[48%] font-display text-7xl text-navyclub/[0.05] [animation-delay:-9s] motion-reduce:animate-none">س</span>
          <span className="motion-safe:animate-glyph-float absolute left-[82%] top-[72%] font-display text-6xl text-electric/[0.07] [animation-delay:-4s] motion-reduce:animate-none">ش</span>
          <span className="motion-safe:animate-glyph-drift absolute left-[48%] top-[88%] font-display text-5xl text-skyclub/[0.10] [animation-delay:-6s] motion-reduce:animate-none">ع</span>
        </div>
        <GeometricPattern
          color="#C3E6F9"
          opacity={0.1}
          className="pointer-events-none absolute right-0 top-0 z-[1] h-full w-[55%]"
        />
        <div className="relative z-[2] mx-auto grid max-w-[1180px] items-center gap-10 px-7 py-16 md:min-h-[590px] md:grid-cols-[1.05fr_0.95fr] md:py-20 lg:gap-16">
          <div className="animate-[fade-in-up_0.7s_ease-out_both]">
            <p className="mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.15em] text-electric before:h-0.5 before:w-6 before:bg-skyclub before:content-['']">
              Lycée Maba Diakhou Ba
            </p>
            <h1 className="mb-6 max-w-[12ch] text-[clamp(2.65rem,8vw,4.65rem)] leading-[1.04] tracking-[-0.045em] text-navyclub">
              Le Club Arabe : langue, culture et savoir partagés
            </h1>
            <p className="mb-7 max-w-[48ch] text-[1.05rem] text-navyclub/80">
              Un espace dédié à la langue arabe, à la culture, à l'apprentissage,
              au partage et aux activités éducatives et culturelles.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/inscription" className="inline-flex min-h-12 items-center justify-center rounded-full bg-skyclub px-6 py-3 text-[0.94rem] font-semibold text-navyclub shadow-soft transition hover:-translate-y-0.5 hover:bg-blueclubLight">
                S'inscrire au club
              </Link>
              <Link href="/a-propos" className="inline-flex min-h-12 items-center justify-center rounded-full border border-navyclub/25 px-6 py-3 text-[0.94rem] font-semibold text-navyclub transition hover:-translate-y-0.5 hover:border-electric hover:bg-blueclubLight/55">
                Découvrir le club
              </Link>
              <Link href="/aide" className="inline-flex min-h-12 items-center justify-center rounded-full border border-navyclub/25 px-6 py-3 text-[0.94rem] font-semibold text-navyclub transition hover:-translate-y-0.5 hover:border-electric hover:bg-blueclubLight/55">
                Besoin d’aide ?
              </Link>
            </div>
          </div>
          <div className="relative grid min-h-[270px] place-items-center animate-[fade-in-up_0.7s_ease-out_both] md:min-h-[390px]" aria-hidden="true">
            <div className="relative grid aspect-square w-[235px] place-items-center rounded-full border border-electric/35 bg-[radial-gradient(circle,rgba(0,191,253,0.10)_0_45%,transparent_46%),repeating-conic-gradient(from_0deg,rgba(0,127,255,0.14)_0_1deg,transparent_1deg_15deg)] shadow-[0_0_0_18px_rgba(0,127,255,0.035),0_0_0_42px_rgba(0,127,255,0.025)] md:w-[330px]">
              <div className="absolute inset-5 rounded-full border border-electric/30" />
              <div className="absolute inset-10 rounded-full border border-dashed border-electric/30" />
              <Image
                src="/images/logo.png"
                alt=""
                width={142}
                height={142}
                priority
                className="z-10 h-[112px] w-[112px] rounded-full border-[5px] border-white object-cover shadow-[0_12px_42px_rgba(0,49,133,0.18)] md:h-[142px] md:w-[142px]"
              />
            </div>
            <span className="absolute bottom-[8%] right-[4%] font-display text-[clamp(2rem,5vw,3.5rem)] leading-none text-electric -rotate-[8deg]">العربية</span>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-20 lg:py-[88px]">
        <div className="mx-auto max-w-[1180px] px-7">
          <p className="mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.15em] text-electric before:h-0.5 before:w-6 before:bg-skyclub before:content-['']">
            Ce que propose le club
          </p>
          <h2 className="max-w-[30ch]">
            Apprendre, débattre et célébrer la culture arabe ensemble
          </h2>
          <div className="mt-9 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                titre: "Apprentissage de l'arabe",
                texte: "Cours, ateliers de langue et de calligraphie ouverts à tous les niveaux.",
              },
              {
                titre: "Conférences & débats",
                texte: "Rencontres, concours de récitation et discussions sur la culture arabe.",
              },
              {
                titre: "Journées culturelles",
                texte: "Événements et activités éducatives tout au long de l'année scolaire.",
              },
            ].map((item, index) => (
              <div key={item.titre} className="min-h-[225px] rounded-2xl border border-blueclubLight bg-white p-7 shadow-soft transition duration-200 hover:-translate-y-1 hover:border-skyclub/70 hover:shadow-hover">
                <span className="mb-6 inline-block text-xs font-bold tracking-[0.13em] text-skyclub">0{index + 1}</span>
                <h3>{item.titre}</h3>
                <p>{item.texte}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <hr className="h-px border-0 bg-blueclubLight" />

      <section className="py-16 md:py-20 lg:py-[88px]">
        <div className="mx-auto max-w-[1180px] px-7">
          <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.15em] text-electric before:h-0.5 before:w-6 before:bg-skyclub before:content-['']">
                Dernières nouvelles
              </p>
              <h2 className="mb-0">Actualités du club</h2>
            </div>
            <Link href="/actualites" className="inline-flex items-center gap-2 pb-2 text-[0.9rem] font-semibold text-electric no-underline">
              Toutes les actualités <span aria-hidden="true" className="text-lg transition hover:translate-x-1">→</span>
            </Link>
          </div>

          {actualites.length === 0 ? (
            <p className="mt-6 text-[#335A98]">
              Aucune actualité publiée pour le moment. Revenez bientôt !
            </p>
          ) : (
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {actualites.map((a: any, i: number) => (
                <article key={i} className="min-h-[210px] rounded-2xl border border-blueclubLight bg-white p-7 shadow-soft transition duration-200 hover:-translate-y-1 hover:border-skyclub/70 hover:shadow-hover">
                  <p className="mb-4 text-xs uppercase tracking-[0.04em] text-[#335A98]">
                    {a.publie_le
                      ? new Date(a.publie_le).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })
                      : "Actualité du club"}
                  </p>
                  <h3>{a.titre}</h3>
                  <p>{a.description?.slice(0, 130)}{a.description?.length > 130 ? "…" : ""}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="relative overflow-hidden bg-blueclubLight py-16 text-center md:py-20">
        <div className="mx-auto max-w-[1180px] px-7">
          <p className="mb-3 flex items-center justify-center gap-3 text-xs font-bold uppercase tracking-[0.15em] text-electric before:h-0.5 before:w-6 before:bg-skyclub before:content-['']">
            Fais partie de l'aventure
          </p>
          <h2>Envie de rejoindre le Club Arabe ?</h2>
          <p className="mx-auto mb-6 max-w-[56ch] text-[#335A98]">
            L'inscription ne prend que quelques minutes. Ta demande sera examinée
            par l'administration du club avant validation.
          </p>
          <Link href="/inscription" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-electric px-6 py-3 text-[0.94rem] font-semibold text-white shadow-[0_7px_18px_rgba(0,127,255,0.18)] transition hover:-translate-y-0.5 hover:bg-navyclub">
            Rejoindre le club <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
