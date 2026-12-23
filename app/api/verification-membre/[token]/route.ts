import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabaseAdmin";
import { obtenirStatutCarte } from "@/lib/memberCards";

const uuidValide = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(
  _request: NextRequest,
  { params }: { params: { token: string } }
) {
  if (!uuidValide.test(params.token)) {
    return NextResponse.json({ error: "Carte introuvable." }, { status: 404 });
  }

  const { data: membre, error } = await createAdminClient()
    .from("membres")
    .select("numero_membre, prenom, nom, classe, annee_scolaire, statut, photo_url, photo_public")
    .eq("verification_token", params.token)
    .maybeSingle();

  if (error) {
    console.error("Impossible de vérifier le jeton de carte membre :", error);
    return NextResponse.json(
      { error: "La vérification est temporairement indisponible." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
  if (!membre) {
    return NextResponse.json({ error: "Carte introuvable." }, { status: 404 });
  }

  const statut = obtenirStatutCarte(membre.statut, membre.annee_scolaire);
  return NextResponse.json(
    {
      membre: {
        numero_membre: membre.numero_membre,
        prenom: membre.prenom,
        nom: membre.nom,
        classe: membre.classe,
        annee_scolaire: membre.annee_scolaire,
        statut,
        valide: statut === "actif",
        photo_url: membre.photo_public ? membre.photo_url : null,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
