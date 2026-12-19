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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  function AvatarMembre() {
    return (
      <Link
        href="/membre/profil"
        onClick={() => setMenuOuvert(false)}
        title="Mon profil"
        style={{ display: "flex", alignItems: "center", gap: 8, textDecoration: "none" }}
      >
        {membre?.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={membre.photo_url}
            alt={membre.prenom}
            style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }}
          />
        ) : (
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: "50%",
              background: "var(--electric)",
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 700,
              fontSize: "0.9rem",
            }}
          >
            {membre?.prenom?.[0]}
          </div>
        )}
      </Link>
    );
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link
          href="/"
          onClick={() => setMenuOuvert(false)}
          className="navbar-brand"
        >
          <Image
            src="/images/logo.png"
            alt="Logo du Club Arabe"
            width={48}
            height={48}
            priority
          />
          <span>Club Arabe <span>· LMDB</span></span>
        </Link>

        <nav className="navbar-desktop-links" aria-label="Navigation principale">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`navbar-link${pathname === l.href ? " navbar-link-active" : ""}`}
              aria-current={pathname === l.href ? "page" : undefined}
            >
              {l.label}
            </Link>
          ))}
          <Link href="/inscription" className="btn btn-primary" style={{ padding: "10px 20px" }}>
            S'inscrire
          </Link>
          {membre ? (
            <AvatarMembre />
          ) : (
            <Link href="/membre" className="btn btn-outline" style={{ padding: "10px 18px" }}>
              Se connecter
            </Link>
          )}
        </nav>

        {/* Bouton hamburger (mobile uniquement) */}
        <button
          className="navbar-toggle"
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
          className="navbar-mobile-menu"
          aria-label="Navigation mobile"
        >
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setMenuOuvert(false)}
              aria-current={pathname === l.href ? "page" : undefined}
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/inscription"
            onClick={() => setMenuOuvert(false)}
            className="btn btn-primary"
            style={{ marginTop: 16 }}
          >
            S'inscrire
          </Link>
          {membre ? (
            <div style={{ marginTop: 12 }}>
              <AvatarMembre />
            </div>
          ) : (
            <Link
              href="/membre"
              onClick={() => setMenuOuvert(false)}
              className="btn btn-outline"
              style={{ marginTop: 8 }}
            >
              Se connecter
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}