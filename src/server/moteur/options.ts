import type { Cours } from "@/domain/catalogue";
import type { Preferences } from "@/domain/etudiant/preferences";
import type { ContexteMoteur } from "@/server/moteur/contexte";
import { evaluerOption, touchePlage } from "@/server/moteur/evaluation";
import { seancesCompletes } from "@/server/moteur/horaires";
import type { Option } from "@/server/moteur/recherche";

export interface OptionsConstruites {
  options: Option[];
  // Cours écartés avant la recherche, gardés pour expliquer un blocage.
  // Écartés par l'étudiant lui-même.
  exclusEtudiant: Cours[];
  sansHoraire: Cours[];
  exclusLangue: Cours[];
  exclusPlages: Cours[];
}

// Clés d'équivalence des cours que l'étudiant veut absolument : une variante linguistique suffit.
export const clesImposees = (contexte: ContexteMoteur, preferences: Preferences) =>
  new Set(preferences.cours_imposes.map(contexte.admissibilite.cleEquivalence));

// Une option = un cours admissible et non écarté par l'étudiant, dans un groupe précis de la session source,
// dans une langue acceptée et hors de toute indisponibilité.
export function construireOptions(
  contexte: ContexteMoteur,
  preferences: Preferences,
): OptionsConstruites {
  const { catalogue, admissibilite, session, progression } = contexte;
  const resultat: OptionsConstruites = {
    options: [],
    exclusEtudiant: [],
    sansHoraire: [],
    exclusLangue: [],
    exclusPlages: [],
  };
  const imposees = clesImposees(contexte, preferences);
  const exclues = new Set(preferences.cours_exclus.map(admissibilite.cleEquivalence));

  for (const cours of admissibilite.admissibles) {
    if (exclues.has(admissibilite.cleEquivalence(cours.id))) {
      resultat.exclusEtudiant.push(cours);
      continue;
    }
    const groupes = catalogue.groupes
      .filter((g) => g.cours_id === cours.id && g.session_id === session.session_source.id)
      .map((g) => ({ groupe: g, seances: seancesCompletes(g) }))
      .filter((g) => g.seances !== null);
    if (groupes.length === 0) {
      resultat.sansHoraire.push(cours);
      continue;
    }
    if (cours.langue && !preferences.langues.includes(cours.langue)) {
      resultat.exclusLangue.push(cours);
      continue;
    }
    const indisponibles = preferences.plages_interdites.filter((p) => p.niveau === "indisponible");
    const compatibles = groupes.filter(
      ({ seances }) => !indisponibles.some((p) => touchePlage(seances!, p)),
    );
    if (compatibles.length === 0) {
      resultat.exclusPlages.push(cours);
      continue;
    }
    const cle = admissibilite.cleEquivalence(cours.id);
    for (const { groupe, seances } of compatibles) {
      resultat.options.push({
        cours,
        cle,
        groupe: groupe.numero,
        groupe_id: groupe.id,
        est_groupe_provisoire: groupe.est_provisoire,
        seances: seances!,
        evaluation: evaluerOption(
          cours,
          seances!,
          preferences,
          progression,
          session.saison,
          imposees.has(cle),
          contexte.pertinences,
        ),
      });
    }
  }
  return resultat;
}
