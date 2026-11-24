import type { BlocProgression } from "@/domain/etudiant/recommandation";

// Le bilan en deux lignes lisibles d'un coup d'œil : crédits faits face aux crédits requis,
// pour les cours obligatoires puis pour les cours à option. Aucune décision : une somme des blocs du moteur.
export interface LigneBilan {
  faits: number;
  requis: number;
}

// Un bloc sans minimum (cours au choix) ne compte pas : il ne manque jamais rien.
// Un bloc dépassé ne compte que jusqu'à son minimum, pour ne pas masquer un autre bloc incomplet.
function sommer(blocs: BlocProgression[]): LigneBilan | null {
  const comptes = blocs.filter((b) => b.credits_min > 0);
  if (comptes.length === 0) return null;
  return {
    faits: comptes.reduce((s, b) => s + Math.min(b.credits_faits, b.credits_min), 0),
    requis: comptes.reduce((s, b) => s + b.credits_min, 0),
  };
}

export const lignesBilan = (blocs: BlocProgression[]) => ({
  obligatoires: sommer(blocs.filter((b) => b.est_obligatoire)),
  options: sommer(blocs.filter((b) => !b.est_obligatoire)),
});
