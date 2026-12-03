import type { Preferences } from "@/domain/etudiant/preferences";
import { estObligatoire } from "@/server/moteur/admissibilite";
import type { ContexteMoteur } from "@/server/moteur/composition/contexte";
import {
  clesImposees,
  construireOptions,
  type OptionsConstruites,
} from "@/server/moteur/composition/options";
import {
  enumererCombinaisons,
  type Combinaison,
  type Option,
} from "@/server/moteur/composition/recherche";

export interface Calcul {
  construites: OptionsConstruites;
  combinaisons: Combinaison[];
  // Nombre de cours des combinaisons trouvées ; 0 quand aucune.
  taille: number;
}

type Critere = (choisies: Option[]) => boolean;

// Concomitant : un cours n'entre dans un scénario qu'avec, pour chaque exigence, l'un de ses cours requis la même session.
function critereConcomitants(contexte: ContexteMoteur): Critere | null {
  const { concomitants } = contexte.regles;
  if (concomitants.size === 0) return null;
  return (choisies) => {
    const cles = new Set(choisies.map((o) => o.cle));
    return choisies.every((o) =>
      (concomitants.get(o.cle) ?? []).every((exigence) => exigence.some((c) => cles.has(c))),
    );
  };
}

// Contraintes sur le scénario entier : règles concomitantes, nombre d'obligatoires choisi.
export function critereScenario(contexte: ContexteMoteur, preferences: Preferences) {
  const criteres: Critere[] = [];
  const concomitants = critereConcomitants(contexte);
  if (concomitants) criteres.push(concomitants);
  const nombreObligatoires = preferences.nombre_obligatoires;
  if (nombreObligatoires !== null)
    criteres.push(
      (choisies) =>
        choisies.filter((o) => estObligatoire(o.cours.categorie)).length === nombreObligatoires,
    );
  if (criteres.length === 0) return undefined;
  return (choisies: Option[]) => criteres.every((critere) => critere(choisies));
}

// Contraintes sur le scénario entier qu'aucune option ne peut satisfaire : inutile de chercher.
function estImpossibleDOffice(options: Option[], preferences: Preferences): boolean {
  const { nombre_obligatoires } = preferences;
  if (nombre_obligatoires === null) return false;
  const obligatoires = new Set(
    options.filter((o) => estObligatoire(o.cours.categorie)).map((o) => o.cle),
  );
  return obligatoires.size < nombre_obligatoires;
}

// Cherche la taille demandée ; si elle n'est pas obligatoire, descend jusqu'à trouver au moins un scénario.
// `limite` borne le nombre de combinaisons gardées par taille (toutes par défaut, jusqu'au garde-fou de la recherche).
export function calculer(
  contexte: ContexteMoteur,
  preferences: Preferences,
  limite?: number,
): Calcul {
  const construites = construireOptions(contexte, preferences);
  if (estImpossibleDOffice(construites.options, preferences))
    return { construites, combinaisons: [], taille: 0 };
  const demandee = preferences.nombre_cours.valeur;
  const requises = clesImposees(contexte, preferences);
  const tailleMin = preferences.nombre_cours.imperatif ? demandee : Math.max(1, requises.size);
  const estAcceptable = critereScenario(contexte, preferences);
  for (let taille = demandee; taille >= tailleMin; taille--) {
    const combinaisons = enumererCombinaisons(
      construites.options,
      taille,
      {
        plafonds: contexte.admissibilite.plafonds,
        creditsProgramme: contexte.admissibilite.creditsProgramme,
      },
      estAcceptable,
      requises,
      limite,
    );
    if (combinaisons.length > 0) return { construites, combinaisons, taille };
  }
  return { construites, combinaisons: [], taille: 0 };
}

// La première combinaison trouvée suffit : le diagnostic n'a besoin que de savoir si elle existe.
export const aUneSolution = (contexte: ContexteMoteur, preferences: Preferences) =>
  calculer(contexte, preferences, 1).combinaisons.length > 0;
