import { SAISON_PAR_LETTRE } from "@/data/sessions";

// Ordre des sessions dans une année universitaire de HEC : hiver, été, automne.
const ORDRE_DANS_L_ANNEE = ["H", "E", "A"] as const;
const LETTRE_ETE = "E";

// Les sessions qui suivent la session de départ, elle comprise, dans l'ordre où l'étudiant les vit.
export function sessionsFutures(depart: string, nombre: number, estEteInclus: boolean): string[] {
  if (!SAISON_PAR_LETTRE[depart.charAt(0)]) return [];
  const sessions: string[] = [];
  let annee = Number(depart.slice(1));
  let rang = ORDRE_DANS_L_ANNEE.indexOf(depart.charAt(0) as (typeof ORDRE_DANS_L_ANNEE)[number]);
  while (sessions.length < nombre) {
    const lettre = ORDRE_DANS_L_ANNEE[rang]!;
    if (estEteInclus || lettre !== LETTRE_ETE || sessions.length === 0)
      sessions.push(`${lettre}${annee}`);
    rang += 1;
    if (rang === ORDRE_DANS_L_ANNEE.length) {
      rang = 0;
      annee += 1;
    }
  }
  return sessions;
}
