"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin/dashboard", label: "Accueil" },
  { href: "/admin/cartes", label: "Cartes membres" },
  { href: "/admin/verification", label: "Scanner" },
  { href: "/admin/paiements", label: "Paiements" },
  { href: "/admin/actualites", label: "Actualités" },
  { href: "/admin/activites", label: "Activités" },
  { href: "/admin/galerie", label: "Galerie" },
  { href: "/admin/notifications", label: "Notifications" },
  { href: "/admin/bureau", label: "Bureau" },
  { href: "/admin/assistant", label: "Assistant IA" },
  { href: "/admin/infos-paiement", label: "Infos paiement" },
];

export default function AdminMobileNav() {
  const pathname = usePathname();

  if (!pathname?.startsWith("/admin/")) return null;

  return (
    <nav
      aria-label="Navigation administrateur"
      className="sticky top-0 z-40 border-b border-[#dfe7f1] bg-white/95 px-3 py-2 backdrop-blur-xl lg:hidden"
    >
      <div className="flex snap-x gap-2 overflow-x-auto pb-1">
        {links.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`shrink-0 snap-start rounded-full px-3.5 py-2 text-xs font-semibold no-underline transition ${
                active
                  ? "bg-navyclub text-white"
                  : "bg-[#f1f5f9] text-[#526b88] hover:bg-blueclubLight"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
