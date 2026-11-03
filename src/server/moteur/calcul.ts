import type { Preferences } from "@/domain/preferences";
import { estObligatoire } from "@/server/moteur/admissibilite";
import type { ContexteMoteur } from "@/server/moteur/contexte";
import { aDesInterets, interetsSatisfaits } from "@/server/moteur/interets";
import { clesImposees, construireOptions, type OptionsConstruites } from "@/server/moteur/options";
import { enumererCombinaisons, type Combinaison, type Option } from "@/server/moteur/recherche";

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

// Contraintes sur le scénario entier : règles concomitantes, intérêt obligatoire, nombre d'obligatoires choisi.
export function critereScenario(contexte: ContexteMoteur, preferences: Preferences) {
  const criteres: Critere[] = [];
  const concomitants = critereConcomitants(contexte);
  if (concomitants) criteres.push(concomitants);
  const { interets } = preferences;
  if (interets.imperatif && aDesInterets(interets))
    criteres.push((choisies) =>
      choisies.some((o) => interetsSatisfaits(o.cours, interets).length > 0),
    );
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
  const { interets, nombre_obligatoires } = preferences;
  if (
    interets.imperatif &&
    aDesInterets(interets) &&
    !options.some((o) => interetsSatisfaits(o.cours, interets).length > 0)
  )
    return true;
  if (nombre_obligatoires === null) return false;
  const obligatoires = new Set(
    options.filter((o) => estObligatoire(o.cours.categorie)).map((o) => o.cle),
  );
  return obligatoires.size < nombre_obligatoires;
}

// Cherche la taille demandée ; si elle n'est pas obligatoire, descend jusqu'à trouver au moins un scénario.
export function calculer(contexte: ContexteMoteur, preferences: Preferences): Calcul {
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
    );
    if (combinaisons.length > 0) return { construites, combinaisons, taille };
  }
  return { construites, combinaisons: [], taille: 0 };
}

export const aUneSolution = (contexte: ContexteMoteur, preferences: Preferences) =>
  calculer(contexte, preferences).combinaisons.length > 0;
