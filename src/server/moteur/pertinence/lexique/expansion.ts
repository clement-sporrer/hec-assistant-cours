import { SYNONYMES_INTERETS } from "@/data/interets/synonymes-interets";
import { termesDuTexte } from "@/server/moteur/pertinence/lexique/normalisation";

// Un terme venu d'un synonyme pèse moins que ce que l'étudiant a écrit.
const POIDS_SYNONYME = 0.6;

interface TermePondere {
  racine: string;
  poids: number;
}

// Séquences de racines de chaque groupe, calculées une fois.
const GROUPES: string[][][] = SYNONYMES_INTERETS.map((groupe) =>
  groupe.map((expression) => termesDuTexte(expression).map((t) => t.racine)),
);

const contientSequence = (racines: string[], sequence: string[]): boolean =>
  sequence.length > 0 &&
  racines.some((_, debut) => sequence.every((r, i) => racines[debut + i] === r));

// Termes de la requête (poids 1), puis ceux des expressions équivalentes (poids réduit).
export function termesDeRequete(requete: string): TermePondere[] {
  const racines = termesDuTexte(requete).map((t) => t.racine);
  const poids = new Map<string, number>(racines.map((r) => [r, 1]));
  for (const groupe of GROUPES) {
    if (!groupe.some((sequence) => contientSequence(racines, sequence))) continue;
    for (const racine of groupe.flat()) if (!poids.has(racine)) poids.set(racine, POIDS_SYNONYME);
  }
  return [...poids].map(([racine, p]) => ({ racine, poids: p }));
}
