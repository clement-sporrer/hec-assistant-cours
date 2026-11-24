import { FAMILLES_INTERETS } from "@/data/interets/familles-interets";
import { classerParInteret } from "@/server/moteur/pertinence/classer";
import { coursDeLaFamille } from "@/server/moteur/pertinence/familles";
import type { IndexCours } from "@/server/moteur/pertinence/lexique/index-cours";
import type { PertinenceCours, PertinenceInterets } from "@/server/moteur/pertinence/types";

export interface InteretsSaisis {
  texte?: string | undefined;
  familles?: readonly string[] | undefined;
}

// Ce que l'étudiant a demandé (sujet libre et familles) en une seule table de proximités : pour chaque cours,
// la meilleure des origines. Null quand il n'a rien demandé. Une famille inconnue est ignorée ici : le moteur la refuse avant.
export function pertinencesDesInterets(
  index: IndexCours,
  interets: InteretsSaisis,
): PertinenceInterets | null {
  const sujet = classerParInteret(index, interets.texte ?? "");
  const familles = FAMILLES_INTERETS.filter((f) => interets.familles?.includes(f.id));
  if (sujet.sujet === "" && familles.length === 0) return null;
  const parCode = new Map<string, PertinenceCours>(sujet.parCode);
  for (const famille of familles)
    for (const [code, pertinence] of coursDeLaFamille(index, famille)) {
      const actuelle = parCode.get(code);
      if (!actuelle || pertinence.score > actuelle.score) parCode.set(code, pertinence);
    }
  return {
    sujet: sujet.sujet,
    familles: familles.map((f) => f.libelle),
    parCode,
    codesDecrits: sujet.codesDecrits,
  };
}
