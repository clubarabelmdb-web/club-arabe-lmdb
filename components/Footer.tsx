"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Footer() {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/membre")) {
    return null;
  }

  return (
    <footer className="mt-12 border-t border-navyclub/10 bg-[linear-gradient(135deg,#C3E6F9_0%,#edf8ff_100%)] text-navyclub md:mt-[72px]">
      <div className="mx-auto grid max-w-[1180px] gap-10 px-5 pb-10 pt-12 sm:px-7 md:grid-cols-[1.55fr_0.75fr_0.9fr] md:gap-12 md:pb-12 md:pt-14">
        <div className="max-w-[44ch]">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-electric">Lycée Maba Diakhou Ba</p>
          <h2 className="mb-4 text-[1.35rem] text-navyclub">Club Arabe · LMDB</h2>
          <p className="mb-0 leading-7 text-navyclub/75">
            Un espace dédié à la langue arabe, à la culture, à l'apprentissage et
            au partage — Lycée Maba Diakhou Ba.
          </p>
        </div>
        <div>
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.13em] text-electric">Explorer</p>
          <nav className="grid gap-2.5" aria-label="Liens utiles">
            <Link className="w-fit text-[0.94rem] text-navyclub/80 no-underline transition hover:text-electric" href="/a-propos">À propos</Link>
            <Link className="w-fit text-[0.94rem] text-navyclub/80 no-underline transition hover:text-electric" href="/actualites">Actualités</Link>
            <Link className="w-fit text-[0.94rem] text-navyclub/80 no-underline transition hover:text-electric" href="/activites">Activités</Link>
            <Link className="w-fit text-[0.94rem] text-navyclub/80 no-underline transition hover:text-electric" href="/aide">Aliou, assistant IA</Link>
            <Link className="w-fit text-[0.94rem] text-navyclub/80 no-underline transition hover:text-electric" href="/inscription">Rejoindre le club</Link>
          </nav>
        </div>
        <div>
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.13em] text-electric">Restons en contact</p>
          <nav className="grid gap-2.5" aria-label="Contact">
            <Link className="w-fit text-[0.94rem] text-navyclub/80 no-underline transition hover:text-electric" href="/contact">Formulaire de contact</Link>
            <Link className="w-fit text-[0.94rem] text-navyclub/80 no-underline transition hover:text-electric" href="/cotisation">Cotisation</Link>
            <Link className="w-fit text-[0.94rem] text-navyclub/80 no-underline transition hover:text-electric" href="/membre">Espace membre</Link>
          </nav>
        </div>
      </div>
      <p className="m-0 border-t border-navyclub/15 px-6 py-4 text-center text-[0.83rem] text-navyclub/70">
        © {new Date().getFullYear()} Club Arabe — Lycée Maba Diakhou Ba
      </p>
    </footer>
  );
}
