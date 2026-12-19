import Link from "next/link";

export default function CreerCompte() {
  return (
    <main>
      <section className="section" style={{ maxWidth: 420, margin: "0 auto" }}>
        <div className="container">
          <p className="eyebrow-line">Espace membre</p>
          <h1 style={{ fontSize: "1.7rem" }}>Activer mon compte</h1>
          <p style={{ color: "#335A98" }}>
            Après validation de ton inscription par le club, un e-mail contenant
            un lien sécurisé te permet de choisir ton mot de passe. Ouvre ce lien
            depuis l’e-mail pour activer ton espace membre.
          </p>
          <p style={{ color: "#335A98" }}>
            Tu as déjà activé ton compte ?{" "}
            <Link href="/membre" style={{ color: "var(--electric)" }}>
              Se connecter
            </Link>
          </p>
          <p style={{ color: "#335A98" }}>
            Tu n’as pas reçu le lien ?{" "}
            <Link href="/contact" style={{ color: "var(--electric)" }}>
              Contacte le club
            </Link>
            .
          </p>
        </div>
      </section>
    </main>
  );
}