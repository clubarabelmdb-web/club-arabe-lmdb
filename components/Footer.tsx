import Link from "next/link";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer-inner">
        <div>
          <h2>Club Arabe · LMDB</h2>
          <p>
            Un espace dédié à la langue arabe, à la culture, à l'apprentissage et
            au partage — Lycée Maba Diakhou Ba.
          </p>
        </div>
        <div>
          <p className="footer-heading">Explorer</p>
          <nav className="footer-links" aria-label="Liens utiles">
            <Link href="/a-propos">À propos</Link>
            <Link href="/actualites">Actualités</Link>
            <Link href="/activites">Activités</Link>
            <Link href="/aide">Aide IA</Link>
            <Link href="/inscription">Rejoindre le club</Link>
          </nav>
        </div>
        <div>
          <p className="footer-heading">Restons en contact</p>
          <nav className="footer-links" aria-label="Contact">
            <Link href="/contact">Formulaire de contact</Link>
            <Link href="/cotisation">Cotisation</Link>
            <Link href="/membre">Espace membre</Link>
          </nav>
        </div>
      </div>
      <p className="footer-bottom">
        © {new Date().getFullYear()} Club Arabe — Lycée Maba Diakhou Ba
      </p>
    </footer>
  );
}
