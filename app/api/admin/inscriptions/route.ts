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
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "La requête est invalide." }, { status: 400 });
  }

  const donnees = body as Record<string, unknown>;
  const inscriptionId =
    typeof donnees.inscriptionId === "string" ? donnees.inscriptionId : "";
  const action = donnees.action;
  if (!uuidValide.test(inscriptionId) || (action !== "valider" && action !== "refuser")) {
    return NextResponse.json({ error: "La demande ou l’action est invalide." }, { status: 400 });
  }

  if (action === "refuser") {
    const { error } = await contexte.supabaseAdmin.rpc("refuser_inscription", {
      inscription_id_param: inscriptionId,
    });
    if (error) {
      console.error("Impossible de refuser la demande d’inscription :", error);
      return NextResponse.json({ error: "Impossible de refuser cette demande." }, { status: 500 });
    }
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  }

  const { data, error } = await contexte.supabaseAdmin.rpc("valider_inscription", {
    inscription_id_param: inscriptionId,
    administrateur_user_id_param: contexte.userId,
  });
  if (error) {
    console.error("Impossible de valider la demande d’inscription :", error);
    return NextResponse.json({ error: "Impossible de valider cette demande." }, { status: 500 });
  }

  const membre = Array.isArray(data) ? data[0] : data;
  if (!membre || typeof membre !== "object" || typeof (membre as Record<string, unknown>).id !== "string") {
    console.error("La validation n’a retourné aucune fiche membre.");
    return NextResponse.json({ error: "La validation n’a pas créé de fiche membre." }, { status: 500 });
  }

  return NextResponse.json(
    { membre },
    { status: 201, headers: { "Cache-Control": "no-store" } }
  );
}
