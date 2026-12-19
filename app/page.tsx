import Link from "next/link";
import Image from "next/image";
import GeometricPattern from "@/components/GeometricPattern";
import { createClient } from "@/lib/supabaseClient";

export const revalidate = 60;

async function getDerniereActualite() {
  try {
    const supabase = createClient();
    const { data } = await supabase
      .from("actualites")
      .select("titre, description, publie_le")
      .order("publie_le", { ascending: false })
      .limit(3);
    return data ?? [];
  } catch {
    return [];
  }
}

export default async function Accueil() {
  const actualites = await getDerniereActualite();

  return (
    <main>
      <section className="home-hero">
        <GeometricPattern
          color="#C3E6F9"
          opacity={0.1}
          className="hero-pattern"
        />
        <div className="container hero-grid home-hero-inner">
          <div className="home-hero-copy">
            <p className="eyebrow-line">
              Lycée Maba Diakhou Ba
            </p>
            <h1>
              Le Club Arabe : langue, culture et savoir partagés
            </h1>
            <p>
              Un espace dédié à la langue arabe, à la culture, à l'apprentissage,
              au partage et aux activités éducatives et culturelles.
            </p>
            <div className="home-hero-actions">
              <Link href="/inscription" className="btn btn-sky">
                S'inscrire au club
              </Link>
              <Link href="/a-propos" className="btn home-hero-secondary">
                Découvrir le club
              </Link>
              <Link href="/aide" className="btn home-hero-secondary">
                Besoin d’aide ?
              </Link>
            </div>
          </div>
          <div className="home-hero-art" aria-hidden="true">
            <div className="home-hero-seal">
              <Image
                src="/images/logo.png"
                alt=""
                width={142}
                height={142}
                priority
              />
            </div>
            <span className="home-hero-arabic">العربية</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <p className="eyebrow-line">Ce que propose le club</p>
          <h2 style={{ maxWidth: "30ch" }}>
            Apprendre, débattre et célébrer la culture arabe ensemble
          </h2>
          <div className="grid-3" style={{ marginTop: 36 }}>
            {[
              {
                titre: "Apprentissage de l'arabe",
                texte: "Cours, ateliers de langue et de calligraphie ouverts à tous les niveaux.",
              },
              {
                titre: "Conférences & débats",
                texte: "Rencontres, concours de récitation et discussions sur la culture arabe.",
              },
              {
                titre: "Journées culturelles",
                texte: "Événements et activités éducatives tout au long de l'année scolaire.",
              },
            ].map((item, index) => (
              <div key={item.titre} className="card feature-card">
                <span className="feature-number">0{index + 1}</span>
                <h3>{item.titre}</h3>
                <p>{item.texte}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <hr className="divider" />
      <section className="section">
        <div className="container">
          <div className="news-heading">
            <div>
              <p className="eyebrow-line">Dernières nouvelles</p>
              <h2>Actualités du club</h2>
            </div>
            <Link href="/actualites" className="news-more">
              Toutes les actualités <span aria-hidden="true">→</span>
            </Link>
          </div>

          {actualites.length === 0 ? (
            <p style={{ color: "var(--ink-muted)", marginTop: 24 }}>
              Aucune actualité publiée pour le moment. Revenez bientôt !
            </p>
          ) : (
            <div className="grid-3" style={{ marginTop: 32 }}>
              {actualites.map((a: any, i: number) => (
                <article key={i} className="card news-card">
                  <p className="news-date">
                    {a.publie_le
                      ? new Date(a.publie_le).toLocaleDateString("fr-FR", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })
                      : "Actualité du club"}
                  </p>
                  <h3>{a.titre}</h3>
                  <p>{a.description?.slice(0, 130)}{a.description?.length > 130 ? "…" : ""}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section home-cta">
        <div className="container">
          <p className="eyebrow-line" style={{ justifyContent: "center" }}>Fais partie de l'aventure</p>
          <h2>Envie de rejoindre le Club Arabe ?</h2>
          <p>
            L'inscription ne prend que quelques minutes. Ta demande sera examinée
            par l'administration du club avant validation.
          </p>
          <Link href="/inscription" className="btn btn-primary">
            Rejoindre le club <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </main>
  );
}