import { NextRequest, NextResponse } from "next/server";
import { envoyerInvitationMembre } from "@/lib/memberActivation";
import { verifierAdministrateur } from "@/lib/serverAdmin";

export async function POST(request: NextRequest) {
  const contexte = await verifierAdministrateur(request);
  if ("response" in contexte) return contexte.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "La requête est invalide." }, { status: 400 });
  }
  const membreId =
    body && typeof body === "object" ? (body as Record<string, unknown>).membreId : null;
  if (
    typeof membreId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      membreId
    )
  ) {
    return NextResponse.json({ error: "L’identifiant du membre est invalide." }, { status: 400 });
  }

  const { data: membre, error: membreError } = await contexte.supabaseAdmin
    .from("membres")
    .select("id, email, prenom, numero_membre, statut, user_id")
    .eq("id", membreId)
    .maybeSingle();
  if (membreError) {
    console.error("Impossible de charger la fiche membre :", membreError);
    return NextResponse.json(
      { error: "Impossible de charger cette fiche membre." },
      { status: 500 }
    );
  }
  if (!membre) {
    return NextResponse.json({ error: "Membre introuvable." }, { status: 404 });
  }

  try {
    await envoyerInvitationMembre(contexte.supabaseAdmin, membre);
    return NextResponse.json(
      { emailEnvoye: true },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Impossible d’envoyer le lien d’activation au membre.", {
      membreId,
      message: error instanceof Error ? error.message : "ERREUR_INCONNUE",
    });
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Impossible d’envoyer le lien d’activation. Réessaie plus tard.",
      },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}