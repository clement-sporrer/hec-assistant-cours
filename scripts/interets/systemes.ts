// Les options comparées, chacune : (requête) -> cours classés du plus au moins pertinent.
import { ETIQUETTES } from "@/data/etiquettes";
import { construireIndexBm25, scorerBm25 } from "@/server/moteur/pertinence/bm25";
import { termesDeRequete } from "@/server/moteur/pertinence/expansion";
import { sansAccents, termesDuTexte } from "@/server/moteur/pertinence/normalisation";

export interface Fiche {
  titre: string | null;
  description: string;
}
export type Corpus = Record<string, Fiche>;
export type Systeme = (requete: string) => string[];

export const classerParScore = (scores: Map<string, number>): string[] =>
  [...scores.entries()]
    .filter(([, score]) => score > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([id]) => id);

const POIDS_TITRE = 3;

interface OptionsLexicales {
  racines: boolean;
  poidsTitre: number;
  synonymes?: boolean;
}

const termes = (texte: string, racines: boolean) =>
  termesDuTexte(texte).map((t) => (racines ? t.racine : t.mot));

export function bm25Scores(
  corpus: Corpus,
  options: OptionsLexicales,
): (requete: string) => Map<string, number> {
  const index = construireIndexBm25(
    Object.entries(corpus).map(([id, fiche]) => ({
      id,
      termes: [
        ...Array.from({ length: options.poidsTitre }, () =>
          termes(fiche.titre ?? "", options.racines),
        ).flat(),
        ...termes(fiche.description, options.racines),
      ],
    })),
  );
  return (requete) =>
    scorerBm25(
      index,
      options.synonymes ? termesDeRequete(requete) : termes(requete, options.racines),
    );
}

export const bm25 = (corpus: Corpus, options: OptionsLexicales): Systeme => {
  const scores = bm25Scores(corpus, options);
  return (requete) => classerParScore(scores(requete));
};

// BM25 sur des trigrammes de caractères : tolère les variantes de forme sans règle de racine.
const trigrammes = (texte: string): string[] =>
  sansAccents(texte)
    .split(/[^a-z0-9]+/)
    .filter((m) => m.length > 2)
    .flatMap((m) => {
      const bord = `#${m}#`;
      return Array.from({ length: bord.length - 2 }, (_, i) => bord.slice(i, i + 3));
    });

export function bm25Trigrammes(corpus: Corpus): Systeme {
  const index = construireIndexBm25(
    Object.entries(corpus).map(([id, fiche]) => ({
      id,
      termes: [
        ...trigrammes(fiche.titre ?? ""),
        ...trigrammes(fiche.titre ?? ""),
        ...trigrammes(fiche.description),
      ],
    })),
  );
  return (requete) => classerParScore(scorerBm25(index, trigrammes(requete)));
}

// Option (d) : l'étiquetage actuel. Un thème est retenu si un mot de son libellé figure dans la requête ;
// ses cours passent dans l'ordre des numéros, les autres ne sont jamais proposés.
export function etiquettesActuelles(): Systeme {
  return (requete) => {
    const voulus = new Set(termes(requete, true));
    const codes = ETIQUETTES.filter((e) => termes(e.libelle, true).some((t) => voulus.has(t)))
      .flatMap((e) => e.codes)
      .sort();
    return [...new Set(codes)];
  };
}

export const rangDe = (liste: string[]): Map<string, number> =>
  new Map(liste.map((id, i) => [id, i + 1]));

// Fusion par rangs réciproques : ne dépend pas de l'échelle des scores.
export const RRF_K = 60;
export function fusionRrf(...classements: string[][]): string[] {
  const scores = new Map<string, number>();
  for (const classement of classements)
    classement.forEach((id, i) => scores.set(id, (scores.get(id) ?? 0) + 1 / (RRF_K + i + 1)));
  return classerParScore(scores);
}

// Lissage par voisinage : le score d'un cours reçoit une part de celui de ses plus proches voisins
// (voisins calculés hors ligne à partir des vecteurs denses). Aucun modèle n'est requis à l'exécution.
export function avecVoisins(
  systeme: (requete: string) => Map<string, number>,
  voisins: Map<string, string[]>,
  part: number,
): Systeme {
  return (requete) => {
    const base = systeme(requete);
    const lisse = new Map<string, number>();
    for (const id of new Set([...base.keys(), ...voisins.keys()])) {
      const proches = voisins.get(id) ?? [];
      const moyenneVoisins =
        proches.length === 0
          ? 0
          : proches.reduce((s, v) => s + (base.get(v) ?? 0), 0) / proches.length;
      lisse.set(id, (base.get(id) ?? 0) + part * moyenneVoisins);
    }
    return classerParScore(lisse);
  };
}
