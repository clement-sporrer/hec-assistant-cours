import { codeDeBase } from "@/data/etiquettes";
import type { PertinenceCours, PertinenceInterets } from "@/server/moteur/pertinence/types";

// En dessous de cette part du meilleur score, un recoupement de vocabulaire est du bruit : ni bonus ni raison.
export const SEUIL_PERTINENCE = 0.3;

export type LecturePertinence =
  | { statut: "proche"; pertinence: PertinenceCours }
  // Une description publique existe, mais ne recoupe pas assez le sujet.
  | { statut: "hors_sujet" }
  // Aucune description publique : le sujet ne peut pas être comparé à ce cours.
  | { statut: "sans_description" };

// La version anglaise d'un cours (suffixe A) sans fiche propre se lit sur la fiche de la version française.
function codeLu(pertinences: PertinenceInterets, code: string): string | null {
  if (pertinences.codesDecrits.has(code)) return code;
  const base = codeDeBase(code);
  return pertinences.codesDecrits.has(base) ? base : null;
}

export function lirePertinence(pertinences: PertinenceInterets, code: string): LecturePertinence {
  const lu = codeLu(pertinences, code);
  if (lu === null) return { statut: "sans_description" };
  const pertinence = pertinences.parCode.get(lu);
  return pertinence && pertinence.score >= SEUIL_PERTINENCE
    ? { statut: "proche", pertinence }
    : { statut: "hors_sujet" };
}

export function raisonsDePertinence(texte: string, pertinence: PertinenceCours): string[] {
  const termes =
    pertinence.termes.length > 0
      ? ` : ${pertinence.termes.join(", ")}`
      : " (expressions équivalentes)";
  const raisons = [`Sa description recoupe votre sujet « ${texte} »${termes}`];
  if (pertinence.extrait) raisons.push(`Dans sa description : « ${pertinence.extrait} »`);
  return raisons;
}
