import type { Catalogue, Cours } from "@/domain/catalogue";
import type { Preferences } from "@/domain/preferences";
import { ETIQUETTES, etiquettesDuCode } from "@/data/etiquettes";

type Interets = Preferences["interets"];

export const aDesInterets = (interets: Interets) =>
  interets.domaines.length + interets.etiquettes.length > 0;

// Intérêts déclarés que ce cours satisfait : son domaine s'il est choisi, puis chacun de ses thèmes choisis.
export function interetsSatisfaits(cours: Cours, interets: Interets): string[] {
  const noms: string[] = [];
  if (cours.domaine && interets.domaines.includes(cours.domaine)) noms.push(cours.domaine);
  for (const etiquette of etiquettesDuCode(cours.code))
    if (interets.etiquettes.includes(etiquette.id)) noms.push(etiquette.libelle);
  return noms;
}

// Un intérêt que le catalogue ne connaît pas ne peut correspondre à aucun cours : refusé avant tout calcul,
// sinon la recherche explorerait toutes les combinaisons pour rien.
export function interetInconnu(catalogue: Catalogue, interets: Interets): string | null {
  const domaines = new Set(catalogue.cours.map((c) => c.domaine));
  const etiquettes = new Set(ETIQUETTES.map((e) => e.id));
  return (
    interets.domaines.find((d) => !domaines.has(d)) ??
    interets.etiquettes.find((e) => !etiquettes.has(e)) ??
    null
  );
}
