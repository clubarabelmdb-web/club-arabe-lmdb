import type { Metadata } from "next";
import AssistantPublic from "./AssistantPublic";

export const metadata: Metadata = {
  title: "Aliou, assistant IA — Club Arabe LMDB",
  description:
    "Pose tes questions sur l’inscription, la création de compte, la connexion et les activités du Club Arabe.",
};

export default function AidePage() {
  return (
    <main>
      <section className="section">
        <div className="container" style={{ maxWidth: 780 }}>
          <p className="eyebrow-line">Assistant IA du club</p>
          <h1 style={{ fontSize: "2rem" }}>Aliou est là pour t’aider</h1>
          <p style={{ color: "#335A98", maxWidth: 650 }}>
            Aliou est un assistant IA. Il peut t’expliquer comment rejoindre le club, créer ton compte
            membre, te connecter et trouver les informations utiles.
          </p>
          <div
            className="card"
            style={{ margin: "24px 0", background: "var(--blue-light)", borderColor: "var(--line)" }}
          >
            <p style={{ color: "var(--navy)", fontWeight: 700, margin: "0 0 6px" }}>
              Ta confidentialité compte
            </p>
            <p style={{ color: "#335A98", margin: 0 }}>
              Tes messages sont envoyés à Google Gemini pour générer les réponses et ne sont pas
              enregistrés par le site. N’envoie pas de mot de passe, de code ni d’information
              personnelle.
            </p>
          </div>
          <AssistantPublic />
        </div>
      </section>
    </main>
  );
}
