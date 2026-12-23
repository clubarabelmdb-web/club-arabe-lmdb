import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabaseAdmin";
import { envoyerConfirmationInscription, ErreurEmail } from "@/lib/email";
import { verifierLimiteParAdresse } from "@/lib/rateLimit";

function champTexte(value: unknown, maximum: number): string | null {
  if (typeof value !== "string") return null;
  const texte = value.trim();
  return texte.length > 0 && texte.length <= maximum ? texte : null;
}

export async function POST(request: NextRequest) {
  const tempsAttente = verifierLimiteParAdresse(request, "inscription", 10, 60_000);
  if (tempsAttente !== null) {
    return NextResponse.json(
      { error: "Trop de demandes envoyées. Réessaie dans une minute." },
      {
        status: 429,
        headers: { "Cache-Control": "no-store", "Retry-After": String(tempsAttente) },
      }
    );
  }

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
  const prenom = champTexte(donnees.prenom, 100);
  const nom = champTexte(donnees.nom, 100);
  const classe = champTexte(donnees.classe, 80);
  const telephone = champTexte(donnees.telephone, 40);
  const email = champTexte(donnees.email, 254)?.toLowerCase();
  const anneeScolaire = champTexte(donnees.annee_scolaire, 20);
  const photoPublic = donnees.photo_public === true;
  const photoUrl =
    donnees.photo_url === null || donnees.photo_url === undefined
      ? null
      : champTexte(donnees.photo_url, 2048);
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (
    !prenom ||
    !nom ||
    !classe ||
    !telephone ||
    !email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !anneeScolaire ||
    (donnees.photo_public !== undefined && typeof donnees.photo_public !== "boolean") ||
    (photoPublic && !photoUrl) ||
    (donnees.photo_url !== null &&
      donnees.photo_url !== undefined &&
      (!photoUrl ||
        !supabaseUrl ||
        !photoUrl.startsWith(`${supabaseUrl}/storage/v1/object/public/photos-membres/`)))
  ) {
    return NextResponse.json({ error: "Vérifie les informations du formulaire." }, { status: 400 });
  }

  if (
    !supabaseUrl ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return NextResponse.json(
      { error: "La configuration serveur est incomplète." },
      { status: 500 }
    );
  }

  const supabaseAdmin = createAdminClient();
  const emailPattern = email.replace(/[\\%_]/g, "\\$&");
  const { data: membreExistant, error: rechercheMembreErreur } = await supabaseAdmin
    .from("membres")
    .select("id")
    .ilike("email", emailPattern)
    .limit(1)
    .maybeSingle();
  if (rechercheMembreErreur) {
    console.error("Impossible de vérifier l’adresse e-mail du membre :", rechercheMembreErreur);
    return NextResponse.json(
      { error: "Impossible de vérifier cette adresse e-mail. Réessaie plus tard." },
      { status: 500 }
    );
  }
  if (membreExistant) {
    return NextResponse.json(
      {
        error:
          "Une fiche membre existe déjà avec cette adresse. Contacte l’administration si tu dois recréer ton compte.",
      },
      { status: 409 }
    );
  }

  const { data: inscriptionEnAttente, error: rechercheInscriptionErreur } = await supabaseAdmin
    .from("inscriptions")
    .select("id")
    .ilike("email", emailPattern)
    .eq("statut", "en_attente")
    .limit(1)
    .maybeSingle();
  if (rechercheInscriptionErreur) {
    console.error("Impossible de vérifier les demandes d’inscription :", rechercheInscriptionErreur);
    return NextResponse.json(
      { error: "Impossible de vérifier cette adresse e-mail. Réessaie plus tard." },
      { status: 500 }
    );
  }
  if (inscriptionEnAttente) {
    return NextResponse.json(
      { error: "Une demande avec cette adresse e-mail est déjà en attente de traitement." },
      { status: 409 }
    );
  }

  const { error: insertionErreur } = await supabaseAdmin.from("inscriptions").insert({
    prenom,
    nom,
    classe,
    telephone,
    email,
    annee_scolaire: anneeScolaire,
    photo_url: photoUrl,
    photo_public: photoPublic,
  });
  if (insertionErreur) {
    console.error("Impossible d’enregistrer la demande d’inscription :", insertionErreur);
    return NextResponse.json(
      { error: "Impossible d’enregistrer ta demande. Réessaie ou contacte le club." },
      { status: 500 }
    );
  }

  try {
    await envoyerConfirmationInscription(email, prenom);
    return NextResponse.json(
      { confirmationEnvoyee: true },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("La demande est enregistrée, mais l’e-mail de confirmation n’a pas été envoyé.", {
      code: error instanceof ErreurEmail ? "EMAIL_NON_ENVOYE" : "ERREUR_INATTENDUE",
    });
    return NextResponse.json(
      {
        confirmationEnvoyee: false,
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  }
}
