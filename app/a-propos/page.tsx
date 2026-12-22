import { createClient } from "@/lib/supabaseClient";

export const metadata = { title: "À propos — Club Arabe LMDB" };
export const revalidate = 60;

const activites = [
  "Apprentissage de l'arabe",
  "Conférences",
  "Concours",
  "Débats",
  "Récitations",
  "Activités culturelles",
  "Journées arabes",
  "Activités éducatives",
];

async function getBureau() {
  try {
    const supabase = createClient();
    const { data } = await supabase.from("bureau").select("*").order("ordre", { ascending: true });
    return data ?? [];
  } catch {
    return [];
  }
}

export default async function APropos() {
  const bureau = await getBureau();

  return (
    <main>
      <section className="relative overflow-hidden bg-[linear-gradient(135deg,#fafdff_0%,#edf8ff_100%)] py-20">
        <div className="mx-auto max-w-[1180px] px-7">
          <p className="mb-4 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-electric before:h-0.5 before:w-6 before:bg-skyclub before:content-['']">
            À propos
          </p>
          <h1 className="max-w-[18ch] text-[clamp(2.5rem,7vw,5rem)] leading-[1.02] text-navyclub">
            Le Club Arabe du Lycée Maba Diakhou Ba
          </h1>
          <p className="max-w-[62ch] text-lg leading-8 text-[#335A98]">
            Notre mission est de faire vivre la langue et la culture arabes au
            sein du lycée, à travers l'apprentissage, le partage et des
            activités éducatives ouvertes à tous les élèves.
          </p>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="mx-auto grid max-w-[1180px] gap-6 px-7 md:grid-cols-2">
          <div className="rounded-[28px] border border-blueclubLight bg-white p-8 shadow-soft md:p-10">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.15em] text-skyclub">01</p>
            <h2 className="text-[1.5rem]">Notre vision</h2>
            <p className="mb-0 text-[#335A98]">
              Faire du Club Arabe un espace vivant où chaque élève peut
              découvrir la richesse de la langue et de la culture arabes, dans
              un cadre convivial et éducatif.
            </p>
          </div>
          <div className="rounded-[28px] border border-blueclubLight bg-white p-8 shadow-soft md:p-10">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.15em] text-skyclub">02</p>
            <h2 className="text-[1.5rem]">Nos objectifs</h2>
            <p className="mb-0 text-[#335A98]">
              Encourager l'apprentissage de l'arabe, organiser des activités
              culturelles régulières, et créer des liens entre les élèves
              autour d'un intérêt commun.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-navyclub py-16 md:py-20">
        <div className="mx-auto max-w-[1180px] px-7">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-skyclub">Nos activités</p>
          <h2 className="mb-8 text-white">Ce que nous organisons</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {activites.map((a) => (
              <span
                key={a}
                className="rounded-2xl border border-white/10 bg-white/[0.06] px-5 py-4 text-sm font-semibold text-white/85"
              >
                {a}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="mx-auto max-w-[1180px] px-7">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-electric">Organisation</p>
          <h2>Le bureau du club</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {bureau.map((b: any) => (
              <div key={b.id} className="rounded-[24px] border border-blueclubLight bg-white p-6 text-center shadow-soft">
                <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-blueclubLight font-display text-xl font-bold text-navyclub">
                  {String(b.nom).charAt(0)}
                </div>
                <p className="mb-1 font-bold text-navyclub">{b.poste}</p>
                <p className="mb-0 text-[#335A98]">{b.nom}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}