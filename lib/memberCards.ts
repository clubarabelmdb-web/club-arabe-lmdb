export type StatutCarteMembre = "actif" | "en_attente" | "suspendu" | "expire";
export type MembreVerifie = {
  numero_membre: string;
  prenom: string;
  nom: string;
  classe: string;
  annee_scolaire: string;
  statut: StatutCarteMembre;
  valide: boolean;
  photo_url: string | null;
};

export type DonneesCarteMembre = {
  id: string;
  numero_membre: string;
  prenom: string;
  nom: string;
  classe: string;
  telephone: string;
  email: string;
  annee_scolaire: string;
  photo_url: string | null;
  photo_public: boolean;
  statut: string;
  verification_token: string;
};

export function anneeScolaireExpiree(
  anneeScolaire: string,
  aujourdHui = new Date()
): boolean {
  const correspondance = /^(\d{4})-(\d{4})$/.exec(anneeScolaire);
  if (!correspondance || Number(correspondance[2]) !== Number(correspondance[1]) + 1) {
    return true;
  }

  const finAnnee = Date.UTC(Number(correspondance[2]), 7, 31, 23, 59, 59, 999);
  return aujourdHui.getTime() > finAnnee;
}

export function obtenirStatutCarte(
  statut: string,
  anneeScolaire: string,
  aujourdHui = new Date()
): StatutCarteMembre {
  if (anneeScolaireExpiree(anneeScolaire, aujourdHui)) return "expire";
  if (statut === "suspendu" || statut === "inactif") return "suspendu";
  if (statut === "actif") return "actif";
  return "en_attente";
}

export const libellesStatutCarte: Record<StatutCarteMembre, string> = {
  actif: "Actif",
  en_attente: "En attente",
  suspendu: "Suspendu",
  expire: "Expiré",
};
