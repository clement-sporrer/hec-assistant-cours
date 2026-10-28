import type { Catalogue } from "@/domain/catalogue";

// Un code HEC isolé : 5 chiffres, un A facultatif (version anglaise), sans chiffre ni lettre collés autour.
const CODE_COURS = /(?<![\dA-Za-z])(\d{5}A?)(?![\dA-Za-z])/g;

// Repère dans le texte du relevé les cours du catalogue. Seuls les codes connus comptent :
// un numéro d'étudiant ou une date à 5 chiffres ne correspond à aucun cours.
export function reconnaitreCours(texte: string, catalogue: Catalogue): string[] {
  const idParCode = new Map(
    catalogue.cours.filter((c) => c.type === "cours").map((c) => [c.code, c.id]),
  );
  const ids = new Set<string>();
  for (const [, code] of texte.matchAll(CODE_COURS)) {
    // Une version anglaise retirée du catalogue (ex. 60602A d'une ancienne cohorte) compte pour la version française.
    const id =
      idParCode.get(code!) ?? (code!.endsWith("A") ? idParCode.get(code!.slice(0, -1)) : undefined);
    if (id) ids.add(id);
  }
  return [...ids];
}
