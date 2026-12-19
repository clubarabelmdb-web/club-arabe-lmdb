"use client";

import { FormEvent, useState } from "react";

type Message = {
  role: "user" | "assistant";
  content: string;
};

const questionsExemples = [
  "Comment m’inscrire au club ?",
  "Comment créer mon compte membre ?",
  "Comment me connecter ?",
  "Comment consulter les cotisations ?",
];

export default function AssistantPublic() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function envoyerQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const texte = question.trim();
    if (!texte || envoi) return;

    setErreur(null);
    setEnvoi(true);
    const prochainHistorique = [...messages, { role: "user" as const, content: texte }].slice(-5);
    setMessages(prochainHistorique);
    setQuestion("");

    try {
      const response = await fetch("/api/assistant/public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: prochainHistorique }),
      });
      const data: unknown = await response.json();
      if (!data || typeof data !== "object") {
        throw new Error("Réponse invalide de l’assistante.");
      }
      const result = data as { answer?: unknown; error?: unknown };
      const answer = result.answer;
      if (!response.ok || typeof answer !== "string") {
        throw new Error(
          typeof result.error === "string" ? result.error : "Impossible d’obtenir une réponse."
        );
      }
      setMessages((current) => [...current, { role: "assistant", content: answer }]);
    } catch (sendError) {
      setMessages((current) => current.slice(0, -1));
      setQuestion(texte);
      setErreur(
        sendError instanceof Error ? sendError.message : "Une erreur inattendue est survenue."
      );
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <section aria-label="Conversation avec l’assistante publique">
      {messages.length === 0 ? (
        <div className="card" style={{ marginBottom: 16 }}>
          <p style={{ color: "#335A98", margin: "0 0 12px" }}>
            Commence par une question ou choisis un exemple :
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {questionsExemples.map((exemple) => (
              <button
                key={exemple}
                type="button"
                className="btn btn-outline"
                onClick={() => setQuestion(exemple)}
                style={{ padding: "8px 12px" }}
              >
                {exemple}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div
          aria-live="polite"
          style={{ display: "flex", flexDirection: "column", gap: 12, margin: "24px 0" }}
        >
          {messages.map((message, index) => (
            <div
              key={`${index}-${message.role}`}
              className="card"
              style={{
                alignSelf: message.role === "user" ? "flex-end" : "stretch",
                maxWidth: "90%",
                whiteSpace: "pre-wrap",
                background: message.role === "user" ? "var(--navy)" : undefined,
                color: message.role === "user" ? "var(--white)" : undefined,
              }}
            >
              <strong>{message.role === "user" ? "Toi" : "Assistante"}</strong>
              <p style={{ margin: "6px 0 0" }}>{message.content}</p>
            </div>
          ))}
          {envoi && <p role="status">L’assistante prépare une réponse…</p>}
        </div>
      )}

      {erreur && (
        <p role="alert" style={{ color: "#007FFF" }}>
          {erreur}
        </p>
      )}

      <form onSubmit={envoyerQuestion} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <label htmlFor="question-assistante-publique">Ta question</label>
        <textarea
          id="question-assistante-publique"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          maxLength={800}
          rows={3}
          placeholder="Ex. : Que dois-je faire après avoir envoyé mon inscription ?"
          required
          style={{
            width: "100%",
            padding: "12px 14px",
            border: "1.5px solid var(--line)",
            borderRadius: 3,
            font: "inherit",
            resize: "vertical",
          }}
        />
        <button type="submit" className="btn btn-primary" disabled={envoi || !question.trim()}>
          {envoi ? "Envoi..." : "Envoyer ma question"}
        </button>
      </form>

      <p style={{ color: "#335A98", fontSize: "0.85rem", marginTop: 16 }}>
        L’assistante ne peut pas vérifier une inscription ni accéder aux comptes. Pour une aide
        personnelle, utilise le formulaire de contact du club.
      </p>
    </section>
  );
}
