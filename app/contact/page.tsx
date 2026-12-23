import ContactForm from "./ContactForm";

export const metadata = { title: "Contact — Club Arabe LMDB" };

export default function Contact() {
  return (
    <main>
      <section className="overflow-hidden bg-[linear-gradient(135deg,#fafdff_0%,#edf8ff_100%)] py-14 md:py-20">
        <div className="mx-auto max-w-[1180px] px-5 sm:px-7">
          <p className="mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-electric before:h-0.5 before:w-6 before:bg-skyclub before:content-['']">
            Contact
          </p>
          <h1 className="mb-4 max-w-[14ch] text-[clamp(2.5rem,7vw,4.5rem)] leading-tight">
            Une question ? Écris-nous
          </h1>
          <p className="mb-0 max-w-[58ch] text-lg leading-8 text-[#335A98]">
            Club Arabe — Lycée Maba Diakhou Ba
          </p>
        </div>
      </section>

      <section className="py-14 md:py-20">
        <div className="mx-auto grid max-w-[1180px] gap-8 px-5 sm:px-7 lg:grid-cols-[0.75fr_1.25fr] lg:gap-12">
          <aside className="h-fit rounded-[24px] border border-blueclubLight bg-white p-7 shadow-soft">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.15em] text-electric">Nous joindre</p>
            <h2 className="text-xl">Bureau du Club Arabe</h2>
            <p className="text-[#335A98]">
              Tu peux nous contacter directement au bureau du club ou via WhatsApp.
            </p>
            <a
              href="https://wa.me/221788512779"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-electric px-5 py-3 text-sm font-semibold text-white no-underline shadow-soft transition hover:-translate-y-0.5 hover:bg-navyclub"
            >
              💬 Nous écrire sur WhatsApp
            </a>
          </aside>
          <div className="rounded-[24px] border border-blueclubLight bg-white p-6 shadow-soft md:p-8">
            <ContactForm />
          </div>
        </div>
      </section>
    </main>
  );
}