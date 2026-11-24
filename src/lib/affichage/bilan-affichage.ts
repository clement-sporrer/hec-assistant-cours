import { etatBloc } from "@/domain/etudiant/etat-bloc";
import type { BlocProgression } from "@/domain/etudiant/recommandation";

// Le bilan en deux lignes lisibles d'un coup d'œil : crédits faits face aux crédits requis,
// pour les cours obligatoires puis pour les cours à option. Aucune décision : une somme des blocs du moteur.
export interface LigneBilan {
  faits: number;
  requis: number;
}

// Un bloc facultatif ne compte pas : il ne manque jamais rien.
function sommer(blocs: BlocProgression[]): LigneBilan | null {
  const comptes = blocs.filter((b) => !etatBloc(b).est_facultatif);
  if (comptes.length === 0) return null;
  return {
    faits: comptes.reduce((s, b) => s + etatBloc(b).credits_utiles, 0),
    requis: comptes.reduce((s, b) => s + b.credits_min, 0),
  };
}

export const lignesBilan = (blocs: BlocProgression[]) => ({
  obligatoires: sommer(blocs.filter((b) => b.est_obligatoire)),
  options: sommer(blocs.filter((b) => !b.est_obligatoire)),
});
