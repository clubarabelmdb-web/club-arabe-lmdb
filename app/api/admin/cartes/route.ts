import { NextRequest, NextResponse } from "next/server";
import { obtenirStatutCarte } from "@/lib/memberCards";
import { verifierAdministrateur } from "@/lib/serverAdmin";

const uuidValide = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest) {
  const contexte = await verifierAdministrateur(request);
  if ("response" in contexte) return contexte.response;

  const [{ data: membres, error }, { count: inscriptionsEnAttente, error: erreurInscriptions }] =
    await Promise.all([
      contexte.supabaseAdmin
        .from("membres")
        .select("id, numero_membre, prenom, nom, classe, telephone, email, annee_scolaire, photo_url, photo_public, statut, verification_token")
        .order("cree_le", { ascending: false }),
      contexte.supabaseAdmin
        .from("inscriptions")
        .select("id", { count: "exact", head: true })
        .eq("statut", "en_attente"),
    ]);

  if (error || erreurInscriptions) {
    console.error("Impossible de charger la gestion des cartes :", error ?? erreurInscriptions);
    return NextResponse.json(
      { error: "Impossible de charger les cartes de membres." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  const statistiques = { total: 0, actifs: 0, en_attente: inscriptionsEnAttente ?? 0, suspendus: 0, expires: 0 };
  for (const membre of membres ?? []) {
    statistiques.total += 1;
    const statut = obtenirStatutCarte(membre.statut, membre.annee_scolaire);
    if (statut === "actif") statistiques.actifs += 1;
    else if (statut === "suspendu") statistiques.suspendus += 1;
    else if (statut === "expire") statistiques.expires += 1;
  }

  return NextResponse.json(
    { membres, statistiques },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(request: NextRequest) {
  const contexte = await verifierAdministrateur(request);
  if ("response" in contexte) return contexte.response;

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
  const membreId = typeof donnees.membreId === "string" ? donnees.membreId : "";
  const statut = donnees.statut;
  if (!uuidValide.test(membreId) || (statut !== "actif" && statut !== "suspendu")) {
    return NextResponse.json({ error: "Le membre ou le statut est invalide." }, { status: 400 });
  }

  const { data: membre, error } = await contexte.supabaseAdmin.rpc("mettre_a_jour_statut_membre", {
    membre_id_param: membreId,
    statut_param: statut,
    administrateur_user_id_param: contexte.userId,
  });
  if (error) {
    console.error("Impossible de modifier le statut du membre :", error);
    return NextResponse.json(
      { error: "Impossible de modifier le statut de cette carte." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json({ membre }, { headers: { "Cache-Control": "no-store" } });
}
