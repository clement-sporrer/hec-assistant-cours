import type { Cours } from "@/domain/catalogue";
import type { Preferences } from "@/domain/preferences";
import { etiquettesDuCode } from "@/data/etiquettes";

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
