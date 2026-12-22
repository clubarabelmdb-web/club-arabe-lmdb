import { createClient } from "@/lib/supabaseClient";

export const metadata = { title: "Actualités — Club Arabe LMDB" };
export const revalidate = 60;

async function getActualites() {
  try {
    const supabase = createClient();
    const { data } = await supabase
      .from("actualites")
      .select("*")
      .order("publie_le", { ascending: false });
    return data ?? [];
  } catch {
    return [];
  }
}

export default async function Actualites() {
  const actualites = await getActualites();

  return (
    <main>
      <section className="bg-[linear-gradient(135deg,#fafdff_0%,#edf8ff_100%)] py-16 md:py-20">
        <div className="mx-auto max-w-[1180px] px-7">
          <p className="mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-electric before:h-0.5 before:w-6 before:bg-skyclub before:content-['']">Actualités</p>
          <h1 className="mb-0 text-[clamp(2.5rem,7vw,4.5rem)] leading-tight">Les nouvelles du Club Arabe</h1>
        </div>
      </section>

      <section className="py-16 md:py-20">
        <div className="mx-auto max-w-[1180px] px-7">
          {actualites.length === 0 ? (
            <div className="rounded-[28px] border border-blueclubLight bg-white p-10 text-center text-[#335A98] shadow-soft">
              Aucune actualité publiée pour le moment.
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {actualites.map((a: any) => (
                <article key={a.id} className="group rounded-[24px] border border-blueclubLight bg-white p-7 shadow-soft transition duration-300 hover:-translate-y-1 hover:border-skyclub/60 hover:shadow-hover">
                  <p className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-skyclub">
                    {new Date(a.publie_le).toLocaleDateString("fr-FR", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                    {a.auteur ? ` · ${a.auteur}` : ""}
                  </p>
                  <h2 className="text-xl">{a.titre}</h2>
                  <p className="mb-0 leading-7 text-[#335A98]">{a.description}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
