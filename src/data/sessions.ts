import type { Saison } from "@/domain/catalogue";

export const SAISON_PAR_LETTRE: Record<string, Saison> = { A: "automne", H: "hiver", E: "ete" };

const LIBELLE_SAISON: Record<Saison, string> = { automne: "Automne", hiver: "Hiver", ete: "Été" };

export function libelleSession(id: string): string {
  const saison = SAISON_PAR_LETTRE[id.charAt(0)];
  return saison ? `${LIBELLE_SAISON[saison]} ${id.slice(1)}` : id;
}

export const SESSIONS_CIBLES = ["H2027", "E2027", "A2027"].map((id) => ({
  id,
  libelle: libelleSession(id),
}));
