import { createHash } from "node:crypto";
import { NextRequest } from "next/server";

const limites = new Map<string, { debut: number; total: number }>();

export function verifierLimiteParAdresse(
  request: NextRequest,
  action: string,
  maximum: number,
  dureeMs: number
): number | null {
  const adresse =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "inconnue";
  const cle = createHash("sha256").update(`${action}:${adresse}`).digest("hex");
  const maintenant = Date.now();

  for (const [adresseCle, compteur] of limites) {
    if (maintenant - compteur.debut >= dureeMs) limites.delete(adresseCle);
  }

  const compteur = limites.get(cle);
  if (compteur && maintenant - compteur.debut < dureeMs) {
    if (compteur.total >= maximum) {
      return Math.ceil((dureeMs - (maintenant - compteur.debut)) / 1000);
    }
    compteur.total += 1;
    return null;
  }

  if (limites.size >= 5000) {
    const plusAncienneAdresse = limites.keys().next().value;
    if (plusAncienneAdresse) limites.delete(plusAncienneAdresse);
  }
  limites.set(cle, { debut: maintenant, total: 1 });
  return null;
}
