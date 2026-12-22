import InscriptionForm from "./InscriptionForm";

export const metadata = { title: "Inscription — Club Arabe LMDB" };

export default function Inscription() {
  return (
    <main>
      <section className="min-h-[calc(100vh-82px)] bg-[radial-gradient(circle_at_10%_20%,rgba(0,191,253,0.12),transparent_28%),linear-gradient(135deg,#ffffff_0%,#edf8ff_100%)] py-16 md:py-20">
        <div className="mx-auto grid max-w-[1180px] gap-10 px-7 lg:grid-cols-[0.75fr_1.25fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="mb-4 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-electric before:h-0.5 before:w-6 before:bg-skyclub before:content-['']">
              Rejoindre le club
            </p>
            <h1 className="text-[clamp(2.5rem,6vw,4.2rem)] leading-[1.02]">Ta place commence ici.</h1>
            <p className="max-w-[42ch] text-lg leading-8 text-[#335A98]">
              Remplis ta demande d'adhésion. Elle sera examinée par l'administration avant validation.
            </p>
          </div>
          <div className="rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_24px_70px_rgba(0,49,133,0.10)] sm:p-8">
            <p className="mb-6 text-sm font-semibold text-navyclub">Informations personnelles</p>
            <InscriptionForm />
          </div>
        </div>
      </section>
    </main>
  );
}
