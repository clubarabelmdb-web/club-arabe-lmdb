import nodemailer from "nodemailer";

type EmailMessage = {
  to: string;
  bcc?: string[];
  subject: string;
  text: string;
  html: string;
};

export type NotificationPublication = {
  type: "actualite" | "activite";
  titre: string;
  description: string | null;
  informations: string[];
  lien: string;
};

export class ErreurEmail extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ErreurEmail";
  }
}

function echapperHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function envoyerEmail(message: EmailMessage): Promise<void> {
  const expediteur = process.env.GMAIL_SMTP_USER?.trim() || "clubarabelmdb@gmail.com";
  const motDePasseApplication = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  if (!motDePasseApplication) {
    throw new ErreurEmail(
      "L’envoi d’e-mails n’est pas configuré : ajoute le mot de passe d’application Gmail dans les variables Vercel."
    );
  }

  const transporteur = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: expediteur, pass: motDePasseApplication },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });

  try {
    await transporteur.sendMail({
      from: { name: "Club Arabe LMDB", address: expediteur },
      ...message,
    });
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error && typeof error.code === "string"
        ? error.code
        : "INCONNU";
    console.error("Échec de l’envoi SMTP Gmail.", { code });
    throw new ErreurEmail(
      "Gmail n’a pas accepté l’e-mail. Vérifie le compte expéditeur et son mot de passe d’application."
    );
  } finally {
    transporteur.close();
  }
}

export async function envoyerConfirmationInscription(
  email: string,
  prenom: string
): Promise<void> {
  const nomAffiche = echapperHtml(prenom);
  const texte = `Bonjour ${prenom},\n\nNous avons bien reçu ta demande d’inscription au Club Arabe du Lycée Maba Diakhou Ba. Elle est en attente de vérification par l’administration du club. Tu recevras un autre e-mail après son traitement.\n\nPour toute question, contacte le club depuis https://club-arabe-lmdb.vercel.app/contact.\n\nClub Arabe LMDB`;
  await envoyerEmail({
    to: email,
    subject: "Demande d’inscription reçue — Club Arabe LMDB",
    text: texte,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#003185"><h2>Demande reçue</h2><p>Bonjour ${nomAffiche},</p><p>Nous avons bien reçu ta demande d’inscription au Club Arabe du Lycée Maba Diakhou Ba. Elle est en attente de vérification par l’administration du club.</p><p>Tu recevras un autre e-mail après son traitement.</p><p>Pour toute question, <a href="https://club-arabe-lmdb.vercel.app/contact">contacte le club</a>.</p><p>Club Arabe LMDB</p></div>`,
  });
}

export async function envoyerLienActivation(
  email: string,
  prenom: string,
  numeroMembre: string,
  lien: string
): Promise<void> {
  const nomAffiche = echapperHtml(prenom);
  const numeroAffiche = echapperHtml(numeroMembre);
  const lienAffiche = echapperHtml(lien);
  const texte = `Bonjour ${prenom},\n\nTon inscription au Club Arabe LMDB est validée ! Ton numéro de membre est ${numeroMembre}.\n\nUtilise ce lien sécurisé pour choisir ton mot de passe et accéder à ton espace membre :\n${lien}\n\nNe transfère pas ce lien. Si tu ne l’as pas demandé, contacte le club.\n\nClub Arabe LMDB`;
  await envoyerEmail({
    to: email,
    subject: "Inscription validée — active ton espace membre",
    text: texte,
    html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#003185"><h2>Ton inscription est validée !</h2><p>Bonjour ${nomAffiche},</p><p>Ton numéro de membre est <strong>${numeroAffiche}</strong>.</p><p>Utilise ce lien sécurisé pour choisir ton mot de passe et accéder à ton espace membre :</p><p><a href="${lienAffiche}" style="display:inline-block;padding:12px 20px;background:#007FFF;color:#FFFFFF;text-decoration:none;border-radius:6px">Activer mon espace membre</a></p><p>Ne transfère pas ce lien. Si tu ne l’as pas demandé, contacte le club.</p><p>Club Arabe LMDB</p></div>`,
  });
}

export async function envoyerNotificationPublication(
  publication: NotificationPublication,
  emails: string[]
): Promise<void> {
  const destinataires = Array.from(
    new Set(
      emails
        .map((email) => email.trim().toLowerCase())
        .filter((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    )
  );
  if (destinataires.length === 0) {
    throw new ErreurEmail("Aucun membre actif ne possède une adresse e-mail valide.");
  }

  const typeAffiche = publication.type === "actualite" ? "actualité" : "activité";
  const titre = publication.titre.replace(/[\r\n]+/g, " ").slice(0, 150);
  const titreHtml = echapperHtml(publication.titre);
  const descriptionHtml = publication.description
    ? `<p>${echapperHtml(publication.description).replace(/\r?\n/g, "<br>")}</p>`
    : "";
  const informationsHtml = publication.informations
    .map((information) => `<p>${echapperHtml(information)}</p>`)
    .join("");
  const lienHtml = echapperHtml(publication.lien);

  await envoyerEmail({
    to: "undisclosed-recipients:;",
    bcc: destinataires,
    subject: `Nouvelle ${typeAffiche} : ${titre}`,
    text: [
      `Une nouvelle ${typeAffiche} vient d’être publiée au Club Arabe LMDB.`,
      "",
      publication.titre,
      ...publication.informations,
      ...(publication.description ? ["", publication.description] : []),
      "",
      `Consulter : ${publication.lien}`,
      "",
      "Club Arabe LMDB",
    ].join("\n"),
    html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#003185"><h2>Nouvelle ${typeAffiche}</h2><h3>${titreHtml}</h3>${informationsHtml}${descriptionHtml}<p><a href="${lienHtml}" style="display:inline-block;padding:12px 20px;background:#007FFF;color:#FFFFFF;text-decoration:none;border-radius:6px">Découvrir sur le site</a></p><p>Club Arabe LMDB</p></div>`,
  });
}
