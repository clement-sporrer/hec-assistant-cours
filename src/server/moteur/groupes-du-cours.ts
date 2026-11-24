import type { Preferences } from "@/domain/etudiant/preferences";
import type { EtatGroupe, GroupeDuCours } from "@/domain/etudiant/recommandation";
import type { ContexteMoteur } from "@/server/moteur/contexte";
import { evaluerOption, touchePlage } from "@/server/moteur/evaluation";
import { groupesSeChevauchent, seancesCompletes } from "@/server/moteur/horaires";
import type { Option } from "@/server/moteur/recherche";

// Les groupes d'un cours de l'horaire, chacun avec ce qu'il deviendrait à la place du groupe choisi :
// possible, en chevauchement avec un autre cours de l'horaire, ou sur une indisponibilité (filtre strict).
// Un groupe sans horaire complet n'est pas listé : on ne saurait pas où le placer.
export function groupesDuCours(
  contexte: ContexteMoteur,
  preferences: Preferences,
  choisie: Option,
  horaire: Option[],
): GroupeDuCours[] {
  const { catalogue, session, progression } = contexte;
  const autres = horaire.filter((o) => o.cle !== choisie.cle);
  const indisponibles = preferences.plages_interdites.filter((p) => p.niveau === "indisponible");
  return catalogue.groupes
    .filter((g) => g.cours_id === choisie.cours.id && g.session_id === session.session_source.id)
    .flatMap((groupe): GroupeDuCours[] => {
      const seances = seancesCompletes(groupe);
      if (!seances) return [];
      const conflits = autres
        .filter((o) => groupesSeChevauchent(o.seances, seances))
        .map((o) => o.cours.code);
      const estChoisi = groupe.id === choisie.groupe_id;
      const estIndisponible = indisponibles.some((p) => touchePlage(seances, p));
      const etat: EtatGroupe = estChoisi
        ? "choisi"
        : estIndisponible
          ? "indisponible"
          : conflits.length > 0
            ? "chevauche"
            : "possible";
      const { remarques } = evaluerOption(
        choisie.cours,
        seances,
        preferences,
        progression,
        session.saison,
        false,
      );
      return [
        {
          id: groupe.id,
          numero: groupe.numero,
          seances,
          lieu: groupe.lieu ?? null,
          places: groupe.places ?? null,
          etat,
          conflits: etat === "chevauche" ? conflits : [],
          remarques,
        },
      ];
    })
    .sort((a, b) => ORDRE_ETAT[a.etat] - ORDRE_ETAT[b.etat]);
}

const ORDRE_ETAT: Record<GroupeDuCours["etat"], number> = {
  choisi: 0,
  possible: 1,
  chevauche: 2,
  indisponible: 3,
};
