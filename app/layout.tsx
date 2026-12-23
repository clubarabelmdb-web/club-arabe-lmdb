import type { Metadata } from "next";
import { Amiri, Work_Sans } from "next/font/google";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import "./globals.css";

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-display",
});

const workSans = Work_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "Club Arabe — Lycée Maba Diakhou Ba",
  description:
    "Site officiel du Club Arabe du Lycée Maba Diakhou Ba : inscriptions, actualités, activités et galerie.",
  metadataBase: new URL(
    (process.env.NEXT_PUBLIC_SITE_URL || "https://club-arabe-lmdb.vercel.app").replace(/\/+$/, "")
  ),
  authors: [{ name: "Club Arabe LMDB" }],
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "Club Arabe — Lycée Maba Diakhou Ba",
  },
  twitter: {
    card: "summary",
  },
  verification: {
    google: "WHWrVsikk_9WOXkZs8ndeA7ecqXzD2L2vON1qUxQBiQ",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className={`${amiri.variable} ${workSans.variable}`}>
      <body>
        <a
          href="#contenu-principal"
          className="fixed left-4 top-3 z-[100] -translate-y-24 rounded-full bg-navyclub px-5 py-3 text-sm font-semibold text-white transition focus:translate-y-0"
        >
          Aller au contenu
        </a>
        <Navbar />
        <div id="contenu-principal">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
