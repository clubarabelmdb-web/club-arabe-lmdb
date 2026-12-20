import { NextRequest, NextResponse } from "next/server";
import { verifierAdministrateur } from "@/lib/serverAdmin";

const uuidValide = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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
  if (typeof membreId !== "string" || !uuidValide.test(membreId)) {
    return NextResponse.json({ error: "L’identifiant du membre est invalide." }, { status: 400 });
  }

  const { data: membre, error: rechercheErreur } = await contexte.supabaseAdmin
    .from("membres")
    .select("id, user_id")
    .eq("id", membreId)
    .maybeSingle();
  if (rechercheErreur) {
    console.error("Impossible de charger la fiche membre à supprimer :", rechercheErreur);
    return NextResponse.json(
      { error: "Impossible de charger cette fiche membre." },
      { status: 500 }
    );
  }
  if (!membre) {
    return NextResponse.json({ error: "Membre introuvable." }, { status: 404 });
  }

  if (membre.user_id) {
    const { error: suppressionCompteErreur } =
      await contexte.supabaseAdmin.auth.admin.deleteUser(membre.user_id);
    if (
      suppressionCompteErreur &&
      suppressionCompteErreur.code !== "user_not_found"
    ) {
      console.error("Impossible de supprimer le compte du membre :", {
        code: suppressionCompteErreur.code,
      });
      return NextResponse.json(
        { error: "Impossible de supprimer le compte associé. La fiche membre est conservée." },
        { status: 502 }
      );
    }
  }

  const { error: suppressionMembreErreur } = await contexte.supabaseAdmin
    .from("membres")
    .delete()
    .eq("id", membre.id);
  if (suppressionMembreErreur) {
    console.error("Le compte est supprimé, mais la fiche membre n’a pas pu être supprimée :", {
      membreId,
      erreur: suppressionMembreErreur,
    });
    return NextResponse.json(
      { error: "Le compte est supprimé, mais la fiche reste présente. Réessaie la suppression." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { membreSupprime: true },
    { headers: { "Cache-Control": "no-store" } }
  );
}
