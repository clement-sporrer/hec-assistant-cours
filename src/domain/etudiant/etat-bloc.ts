import type { BlocProgression } from "@/domain/etudiant/recommandation";

// L'état d'un bloc du programme, seule définition de « bloc complété » : le bilan et la progression la partagent.
export interface EtatBloc {
  // Crédits faits plus ceux prévus par l'horaire affiché.
  total: number;
  // Crédits qui comptent pour le minimum : un bloc dépassé ne compte que jusqu'à son minimum,
  // pour ne pas masquer un autre bloc incomplet.
  credits_utiles: number;
  restant: number;
  // Un bloc sans minimum (cours au choix) ne se complète pas : il est facultatif.
  est_facultatif: boolean;
  est_complete: boolean;
  depasse_max: boolean;
}

export function etatBloc(bloc: BlocProgression, prevus = 0): EtatBloc {
  const total = bloc.credits_faits + prevus;
  const est_facultatif = bloc.credits_min === 0;
  const restant = Math.max(0, bloc.credits_min - total);
  return {
    total,
    credits_utiles: Math.min(total, bloc.credits_min),
    restant,
    est_facultatif,
    est_complete: !est_facultatif && restant === 0,
    depasse_max: bloc.credits_max !== null && total > bloc.credits_max,
  };
}
