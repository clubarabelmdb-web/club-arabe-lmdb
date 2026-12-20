import { NextRequest, NextResponse } from "next/server";
import {
  envoyerNotificationPublication,
  ErreurEmail,
  NotificationPublication,
} from "@/lib/email";
import { verifierAdministrateur, type ContexteAdministrateur } from "@/lib/serverAdmin";

function champTexte(value: unknown, maximum: number): string | null {
  if (typeof value !== "string") return null;
  const texte = value.trim();
  return texte.length > 0 && texte.length <= maximum ? texte : null;
}

function champOptionnel(value: unknown, maximum: number): string | null | undefined {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") return undefined;
  const texte = value.trim();
  return texte.length <= maximum ? texte || null : undefined;
}

function dateValide(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

async function notifierMembres(
  supabaseAdmin: ContexteAdministrateur["supabaseAdmin"],
  publication: NotificationPublication
) {
  const { data: membres, error } = await supabaseAdmin
    .from("membres")
    .select("email")
    .eq("statut", "actif");
  if (error) {
    console.error("Impossible de charger les destinataires de la publication :", error);
    return {
      emailEnvoye: false,
      nombreDestinataires: 0,
      avertissement: "La publication est enregistrée, mais la liste des membres n’a pas pu être chargée.",
    };
  }

  const emails = Array.from(
    new Set(
      membres
        .map((membre) => membre.email.trim().toLowerCase())
        .filter((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    )
  );
  if (emails.length === 0) {
    return {
      emailEnvoye: false,
      nombreDestinataires: 0,
      avertissement: "La publication est enregistrée, mais aucun membre actif n’a d’adresse e-mail valide.",
    };
  }

  try {
    await envoyerNotificationPublication(publication, emails);
    return { emailEnvoye: true, nombreDestinataires: emails.length, avertissement: null };
  } catch (error) {
    console.error("La publication est enregistrée, mais les e-mails n’ont pas été envoyés.", {
      code: error instanceof ErreurEmail ? "EMAIL_NON_ENVOYE" : "ERREUR_INATTENDUE",
    });
    return {
      emailEnvoye: false,
      nombreDestinataires: emails.length,
      avertissement: "La publication est enregistrée, mais l’e-mail n’a pas pu être envoyé.",
    };
  }
}

export async function POST(request: NextRequest) {
  const contexte = await verifierAdministrateur(request);
  if ("response" in contexte) return contexte.response;

  const longueur = Number(request.headers.get("content-length"));
  if (Number.isFinite(longueur) && longueur > 20_000) {
    return NextResponse.json({ error: "La requête est trop volumineuse." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "La requête est invalide." }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "La requête est invalide." }, { status: 400 });
  }

  const donnees = body as Record<string, unknown>;
  const titre = champTexte(donnees.titre, 200);
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const imageUrl = champOptionnel(donnees.imageUrl, 2048);
  if (
    !titre ||
    !supabaseUrl ||
    imageUrl === undefined ||
    (imageUrl !== null &&
      !imageUrl.startsWith(`${supabaseUrl}/storage/v1/object/public/galerie/`))
  ) {
    return NextResponse.json({ error: "Les informations de publication sont invalides." }, { status: 400 });
  }

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://club-arabe-lmdb.vercel.app";
  let lien: string;
  try {
    lien = new URL(donnees.type === "actualite" ? "/actualites" : "/activites", siteUrl).toString();
  } catch {
    return NextResponse.json({ error: "L’adresse publique du site est invalide." }, { status: 500 });
  }

  if (donnees.type === "actualite") {
    const description = champTexte(donnees.description, 12_000);
    const auteur = champOptionnel(donnees.auteur, 120);
    if (!description || auteur === undefined) {
      return NextResponse.json({ error: "Le titre, la description ou l’auteur est invalide." }, { status: 400 });
    }

    const { data: actualite, error } = await contexte.supabaseAdmin
      .from("actualites")
      .insert({
        titre,
        description,
        auteur,
        image_url: imageUrl,
      })
      .select("id")
      .single();
    if (error) {
      console.error("Impossible de publier l’actualité :", error);
      return NextResponse.json({ error: "Impossible de publier l’actualité." }, { status: 500 });
    }

    const resultatEmail = await notifierMembres(contexte.supabaseAdmin, {
      type: "actualite",
      titre,
      description,
      informations: auteur ? [`Par ${auteur}`] : [],
      lien,
    });
    return NextResponse.json(
      { publie: true, id: actualite.id, ...resultatEmail },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (donnees.type === "activite") {
    const dateActivite = champTexte(donnees.dateActivite, 10);
    const description = champOptionnel(donnees.description, 8_000);
    const heure = champOptionnel(donnees.heure, 40);
    const lieu = champOptionnel(donnees.lieu, 200);
    const programme = champOptionnel(donnees.programme, 8_000);
    if (
      !dateActivite ||
      !dateValide(dateActivite) ||
      description === undefined ||
      heure === undefined ||
      lieu === undefined ||
      programme === undefined
    ) {
      return NextResponse.json({ error: "Les informations de l’activité sont invalides." }, { status: 400 });
    }

    const { data: activite, error } = await contexte.supabaseAdmin
      .from("activites")
      .insert({
        titre,
        description,
        date_activite: dateActivite,
        heure,
        lieu,
        programme,
        affiche_url: imageUrl,
      })
      .select("id")
      .single();
    if (error) {
      console.error("Impossible de publier l’activité :", error);
      return NextResponse.json({ error: "Impossible de publier l’activité." }, { status: 500 });
    }

    const dateAffichee = new Date(`${dateActivite}T00:00:00`).toLocaleDateString("fr-FR");
    const resultatEmail = await notifierMembres(contexte.supabaseAdmin, {
      type: "activite",
      titre,
      description,
      informations: [
        `Date : ${dateAffichee}`,
        ...(heure ? [`Heure : ${heure}`] : []),
        ...(lieu ? [`Lieu : ${lieu}`] : []),
        ...(programme ? [`Programme : ${programme}`] : []),
      ],
      lien,
    });
    return NextResponse.json(
      { publie: true, id: activite.id, ...resultatEmail },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json({ error: "Le type de publication est invalide." }, { status: 400 });
}
