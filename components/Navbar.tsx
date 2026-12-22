"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabaseClient";

const links = [
  { href: "/", label: "Accueil" },
  { href: "/a-propos", label: "À propos" },
  { href: "/actualites", label: "Actualités" },
  { href: "/activites", label: "Activités" },
  { href: "/aide", label: "Aide IA" },
  { href: "/galerie", label: "Galerie" },
  { href: "/cotisation", label: "Cotisation" },
  { href: "/contact", label: "Contact" },
];

export default function Navbar() {
  const supabase = createClient();
  const pathname = usePathname();
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [membre, setMembre] = useState<{ prenom: string; photo_url: string | null } | null>(
    null
  );

  useEffect(() => {
    verifierConnexion();
  }, []);

  async function verifierConnexion() {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    const { data: m } = await supabase
      .from("membres")
      .select("prenom, photo_url")
      .eq("user_id", data.user.id)
      .maybeSingle();
    if (m) setMembre(m);
  }

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/membre")) {
    return null;
  }

  function AvatarMembre() {
    return (
      <Link
        href="/membre/profil"
        onClick={() => setMenuOuvert(false)}
        title="Mon profil"
        className="flex items-center gap-2 no-underline"
      >
        {membre?.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={membre.photo_url}
            alt={membre.prenom}
            className="h-9 w-9 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-electric text-[0.9rem] font-bold text-white">
            {membre?.prenom?.[0]}
          </div>
        )}
      </Link>
    );
  }

  return (
    <header className="sticky top-0 z-20 border-b border-blueclubLight/85 bg-white/95 backdrop-blur-lg">
      <div className="mx-auto flex min-h-[72px] max-w-[1180px] items-center justify-between gap-3 px-4 sm:min-h-[82px] sm:gap-6 sm:px-7">
        <Link
          href="/"
          onClick={() => setMenuOuvert(false)}
          className="flex shrink-0 items-center gap-2 font-display text-sm font-bold leading-tight text-navyclub no-underline sm:gap-3 sm:text-[1.12rem]"
        >
          <Image
            src="/images/logo.png"
            alt="Logo du Club Arabe"
            width={48}
            height={48}
            priority
            className="h-10 w-10 rounded-full border border-skyclub/40 object-cover sm:h-12 sm:w-12"
          />
          <span className="text-navyclub">
            Club Arabe <span className="text-skyclub">· LMDB</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-3 xl:flex" aria-label="Navigation principale">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`relative whitespace-nowrap px-0 py-2.5 text-[0.88rem] font-medium no-underline transition ${
                pathname === l.href
                  ? "text-electric after:absolute after:bottom-[3px] after:left-0 after:right-0 after:h-0.5 after:bg-skyclub"
                  : "text-[#335A98] hover:text-electric"
              }`}
              aria-current={pathname === l.href ? "page" : undefined}
            >
              {l.label}
            </Link>
          ))}
          <Link href="/inscription" className="inline-flex min-h-11 items-center justify-center rounded-full bg-electric px-5 py-2.5 text-sm font-semibold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-navyclub">
            S'inscrire
          </Link>
          {membre ? (
            <AvatarMembre />
          ) : (
            <Link href="/membre" className="inline-flex min-h-11 items-center justify-center rounded-full border border-navyclub/20 px-[18px] py-2.5 text-sm font-semibold text-navyclub transition hover:border-electric hover:bg-electric hover:text-white">
              Se connecter
            </Link>
          )}
        </nav>

        <button
          type="button"
          className="grid h-11 w-11 place-items-center rounded-full border border-blueclubLight bg-white text-navyclub xl:hidden"
          onClick={() => setMenuOuvert(!menuOuvert)}
          aria-label={menuOuvert ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={menuOuvert}
          aria-controls="navigation-mobile"
        >
          {menuOuvert ? "×" : "☰"}
        </button>
      </div>

      {menuOuvert && (
        <nav
          id="navigation-mobile"
          className="flex flex-col gap-1 border-t border-blueclubLight bg-white px-7 pb-6 pt-2.5 xl:hidden"
          aria-label="Navigation mobile"
        >
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setMenuOuvert(false)}
              aria-current={pathname === l.href ? "page" : undefined}
              className="border-b border-blueclubLight py-3 text-navyclub no-underline"
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/inscription"
            onClick={() => setMenuOuvert(false)}
            className="mt-4 inline-flex min-h-12 items-center justify-center rounded-full bg-electric px-6 py-3 font-semibold text-white"
          >
            S'inscrire
          </Link>
          {membre ? (
            <div className="mt-3">
              <AvatarMembre />
            </div>
          ) : (
            <Link
              href="/membre"
              onClick={() => setMenuOuvert(false)}
              className="mt-2 inline-flex min-h-12 items-center justify-center rounded-full border border-navyclub/20 px-6 py-3 font-semibold text-navyclub"
            >
              Se connecter
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}
