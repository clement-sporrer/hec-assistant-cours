import type { Catalogue, Cours } from "@/domain/catalogue";
import type { BlocProgression } from "@/domain/etudiant/recommandation";
import type { Profil } from "@/domain/etudiant/profil";
import { estCategorieObligatoire, libelleBloc } from "@/data/libelles";
import { CREDITS_PAR_COURS_PRESUMES, estPlanifiable } from "@/server/moteur/admissibilite";

export interface BilanBlocs {
  blocs: BlocProgression[];
  // Crédits prévus par bloc pour une liste de cours (un scénario).
  creditsPrevus: (cours: Cours[]) => Record<string, number>;
  // Vrai si un crédit a été supposé, pour les cours faits ou pour ceux des scénarios.
  estPresume: (cours: Cours[]) => boolean;
}

const creditsDe = (cours: Cours) => cours.credits ?? CREDITS_PAR_COURS_PRESUMES;

// Blocs du programme qui se remplissent avec des cours planifiables, pour le cheminement de l'étudiant.
// Les activités de recherche (mémoire, projet) et les blocs sans minimum publié ne sont pas comptés.
function blocsSuivis(catalogue: Catalogue, profil: Profil) {
  return catalogue.blocs.filter(
    (b) =>
      b.credits_min !== null &&
      (b.cheminement === null || b.cheminement === profil.cheminement) &&
      estPlanifiable(b.categorie),
  );
}

// Crédits faits, prévus et restants par bloc : le chemin vers le diplôme, à côté des scénarios.
export function construireBilanBlocs(catalogue: Catalogue, profil: Profil): BilanBlocs {
  const suivis = blocsSuivis(catalogue, profil);
  const idsReussis = new Set(profil.cours_reussis);
  const reussis = catalogue.cours.filter((c) => idsReussis.has(c.id));
  const sommeParBloc = (cours: Cours[]) =>
    Object.fromEntries(
      suivis.map((b) => [
        b.id,
        cours.filter((c) => c.categorie === b.categorie).reduce((s, c) => s + creditsDe(c), 0),
      ]),
    );
  const faits = sommeParBloc(reussis);
  const categoriesSuivies = new Set(suivis.map((b) => b.categorie));
  const estPresume = (cours: Cours[]) =>
    [...reussis, ...cours].some((c) => c.credits === null && categoriesSuivies.has(c.categorie));

  return {
    blocs: suivis.map((b) => ({
      id: b.id,
      nom: libelleBloc(b),
      credits_min: b.credits_min!,
      credits_max: b.credits_max,
      credits_faits: faits[b.id] ?? 0,
      est_obligatoire: estCategorieObligatoire(b.categorie),
    })),
    creditsPrevus: sommeParBloc,
    estPresume,
  };
}
