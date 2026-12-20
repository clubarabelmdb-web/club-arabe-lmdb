import { createAdminClient } from "@/lib/supabaseAdmin";
import { envoyerLienActivation } from "@/lib/email";

type MembreActivation = {
  id: string;
  email: string;
  prenom: string;
  numero_membre: string;
  statut: string;
  user_id: string | null;
};

export async function envoyerInvitationMembre(
  supabaseAdmin: ReturnType<typeof createAdminClient>,
  membre: MembreActivation
): Promise<void> {
  if (membre.statut !== "actif") {
    throw new Error("Seuls les membres validés peuvent recevoir un lien d’activation.");
  }

  const email = membre.email.trim().toLowerCase();
  let typeLien: "invite" | "recovery" = membre.user_id ? "recovery" : "invite";
  let { data, error } = await supabaseAdmin.auth.admin.generateLink({
    type: typeLien,
    email,
  });

  if (error && typeLien === "invite") {
    typeLien = "recovery";
    ({ data, error } = await supabaseAdmin.auth.admin.generateLink({
      type: typeLien,
      email,
    }));
  }

  const verificationType = data?.properties?.verification_type;
  if (
    error ||
    !data?.user ||
    !data.properties?.hashed_token ||
    (verificationType !== "invite" && verificationType !== "recovery")
  ) {
    console.error("Impossible de générer le lien d’activation du membre.", {
      code: error?.name ?? "LIEN_INVALIDE",
    });
    throw new Error(
      "Impossible de créer le lien d’activation. Vérifie la configuration des redirections d’authentification Supabase."
    );
  }

  if (membre.user_id && data.user.id !== membre.user_id) {
    throw new Error("Le compte d’authentification ne correspond pas à cette fiche membre.");
  }

  if (!membre.user_id) {
    const { data: autreMembre, error: rechercheErreur } = await supabaseAdmin
      .from("membres")
      .select("id")
      .eq("user_id", data.user.id)
      .neq("id", membre.id)
      .maybeSingle();
    if (rechercheErreur) {
      console.error("Impossible de vérifier le lien du compte membre :", rechercheErreur);
      throw new Error("Impossible de vérifier le compte membre.");
    }
    if (autreMembre) {
      throw new Error("Cette adresse e-mail est déjà liée à une autre fiche membre.");
    }

    const { data: membreLie, error: liaisonErreur } = await supabaseAdmin
      .from("membres")
      .update({ user_id: data.user.id })
      .eq("id", membre.id)
      .is("user_id", null)
      .select("id")
      .maybeSingle();
    if (liaisonErreur) {
      console.error("Impossible de lier le compte à la fiche membre :", liaisonErreur);
      throw new Error("Le compte a été créé, mais n’a pas pu être lié à la fiche membre.");
    }
    if (!membreLie) {
      const { data: membreActuel, error: lectureErreur } = await supabaseAdmin
        .from("membres")
        .select("user_id")
        .eq("id", membre.id)
        .maybeSingle();
      if (lectureErreur || membreActuel?.user_id !== data.user.id) {
        throw new Error("Le compte n’a pas pu être lié à la fiche membre.");
      }
    }
  }

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://club-arabe-lmdb.vercel.app"
  ).replace(/\/+$/, "");
  const lienActivation = new URL(`${siteUrl}/membre/definir-mot-de-passe`);
  lienActivation.searchParams.set("token_hash", data.properties.hashed_token);
  lienActivation.searchParams.set("type", verificationType);

  await envoyerLienActivation(
    email,
    membre.prenom,
    membre.numero_membre,
    lienActivation.toString()
  );
}
