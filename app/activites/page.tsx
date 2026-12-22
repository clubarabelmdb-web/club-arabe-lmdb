import { createClient } from "@/lib/supabaseClient";

export const metadata = { title: "Activités — Club Arabe LMDB" };
export const revalidate = 60;

async function getActivites() {
  try {
    const supabase = createClient();
    const { data } = await supabase
      .from("activites")
      .select("*")
      .order("date_activite", { ascending: true });
    return data ?? [];
  } catch {
    return [];
  }
}

export default async function Activites() {
  const activites = await getActivites();

  return (
    <main>
      <section className="overflow-hidden bg-navyclub py-16 text-white md:py-20">
        <div className="mx-auto max-w-[1180px] px-7">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-skyclub">Agenda du club</p>
          <h1 className="mb-5 max-w-[14ch] text-[clamp(2.5rem,7vw,4.5rem)] leading-[1.02] text-white">
            Nos activités à venir
          </h1>
          <p className="max-w-[56ch] text-lg leading-8 text-white/65">
            Ateliers, conférences, compétitions et moments culturels réunis dans un même calendrier.
          </p>
        </div>
      </section>

      <section className="py-16 md:py-20">
        <div className="mx-auto max-w-[1180px] px-7">
          {activites.length === 0 ? (
            <div className="rounded-[28px] border border-blueclubLight bg-white p-10 text-center text-[#335A98] shadow-soft">
              Aucun événement n’est publié pour le moment.
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              {activites.map((a: any) => (
                <article key={a.id} className="overflow-hidden rounded-[24px] border border-blueclubLight bg-white shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-hover">
                  {a.affiche_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.affiche_url} alt="" className="h-56 w-full object-cover" />
                  )}
                  <div className="p-7">
                    <div className="mb-4 flex flex-wrap gap-2 text-xs font-bold uppercase tracking-[0.08em] text-electric">
                      <span>{new Date(`${a.date_activite}T00:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</span>
                      {a.heure && <span>· {a.heure}</span>}
                      {a.lieu && <span>· {a.lieu}</span>}
                    </div>
                    <h2 className="text-xl">{a.titre}</h2>
                    {a.description && <p className="mb-0 leading-7 text-[#335A98]">{a.description}</p>}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
