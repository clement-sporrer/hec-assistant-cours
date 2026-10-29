import type { Preferences } from "@/domain/preferences";
import type { ContexteMoteur } from "@/server/moteur/contexte";
import { evaluerOption, touchePlage } from "@/server/moteur/evaluation";
import { seancesCompletes } from "@/server/moteur/horaires";
import type { Option } from "@/server/moteur/recherche";

export interface OptionsConstruites {
  options: Option[];
  // Comptes servant à expliquer une absence de solution.
  nombreSansHoraire: number;
  nombreExclusLangue: number;
  nombreExclusPlages: number;
}

// Clés d'équivalence des cours que l'étudiant veut absolument : une variante linguistique suffit.
export const clesImposees = (contexte: ContexteMoteur, preferences: Preferences) =>
  new Set(preferences.cours_imposes.map(contexte.admissibilite.cleEquivalence));

// Une option = un cours admissible dans un groupe précis de la session source,
// dans une langue acceptée et hors de toute indisponibilité.
export function construireOptions(
  contexte: ContexteMoteur,
  preferences: Preferences,
): OptionsConstruites {
  const { catalogue, admissibilite, session, progression } = contexte;
  const resultat: OptionsConstruites = {
    options: [],
    nombreSansHoraire: 0,
    nombreExclusLangue: 0,
    nombreExclusPlages: 0,
  };
  const imposees = clesImposees(contexte, preferences);

  for (const cours of admissibilite.admissibles) {
    const groupes = catalogue.groupes
      .filter((g) => g.cours_id === cours.id && g.session_id === session.session_source.id)
      .map((g) => ({ groupe: g, seances: seancesCompletes(g) }))
      .filter((g) => g.seances !== null);
    if (groupes.length === 0) {
      resultat.nombreSansHoraire++;
      continue;
    }
    if (cours.langue && !preferences.langues.includes(cours.langue)) {
      resultat.nombreExclusLangue++;
      continue;
    }
    const indisponibles = preferences.plages_interdites.filter((p) => p.niveau === "indisponible");
    const compatibles = groupes.filter(
      ({ seances }) => !indisponibles.some((p) => touchePlage(seances!, p)),
    );
    if (compatibles.length === 0) {
      resultat.nombreExclusPlages++;
      continue;
    }
    const cle = admissibilite.cleEquivalence(cours.id);
    for (const { groupe, seances } of compatibles) {
      resultat.options.push({
        cours,
        cle,
        groupe: groupe.numero,
        seances: seances!,
        evaluation: evaluerOption(
          cours,
          seances!,
          preferences,
          progression,
          session.saison,
          imposees.has(cle),
        ),
      });
    }
  }
  return resultat;
}
