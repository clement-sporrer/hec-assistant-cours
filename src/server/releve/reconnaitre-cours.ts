import type { Catalogue } from "@/domain/catalogue";

// Un code HEC isolé : 5 chiffres, un A facultatif (version anglaise), sans chiffre ni lettre collés autour.
const CODE_COURS = /(?<![\dA-Za-z])(\d{5}A?)(?![\dA-Za-z])/g;
// Sur une ligne de cours du relevé, la note suit le nombre de crédits (« 3.0 B+ », « 3.0 ** » en cours).
// E est la note d'échec de HEC : ce cours n'est pas fait. Hypothèse tirée d'un seul vrai relevé (dette n° 7).
const NOTE_ECHEC = /\b\d+[.,]\d\s+E\b/;

// Repère dans le texte du relevé les cours du catalogue réussis ou en cours. Seuls les codes connus comptent :
// un numéro d'étudiant ou une date à 5 chiffres ne correspond à aucun cours. Un cours échoué puis repris et
// réussi compte, par sa ligne réussie.
export function reconnaitreCours(texte: string, catalogue: Catalogue): string[] {
  const idParCode = new Map(
    catalogue.cours.filter((c) => c.type === "cours").map((c) => [c.code, c.id]),
  );
  const ids = new Set<string>();
  for (const ligne of texte.split("\n")) {
    if (NOTE_ECHEC.test(ligne)) continue;
    for (const [, code] of ligne.matchAll(CODE_COURS)) {
      // Une version anglaise retirée du catalogue (ex. 60602A d'une ancienne cohorte) compte pour la française.
      const id =
        idParCode.get(code!) ??
        (code!.endsWith("A") ? idParCode.get(code!.slice(0, -1)) : undefined);
      if (id) ids.add(id);
    }
  }
  return [...ids];
}
