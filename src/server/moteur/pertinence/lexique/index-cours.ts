import { construireIndexBm25, type IndexBm25 } from "@/server/moteur/pertinence/lexique/bm25";
import { termesDuTexte } from "@/server/moteur/pertinence/lexique/normalisation";

export interface FicheIndexee {
  titre: string | null;
  description: string;
}

export interface IndexCours {
  bm25: IndexBm25;
  fiches: ReadonlyMap<string, FicheIndexee>;
}

// Le titre dit l'essentiel du cours : ses mots comptent trois fois ceux de la description.
export const POIDS_TITRE = 3;

export function construireIndexCours(fiches: Record<string, FicheIndexee>): IndexCours {
  const documents = Object.entries(fiches).map(([id, fiche]) => {
    const titre = termesDuTexte(fiche.titre ?? "").map((t) => t.racine);
    return {
      id,
      termes: [
        ...Array.from({ length: POIDS_TITRE }, () => titre).flat(),
        ...termesDuTexte(fiche.description).map((t) => t.racine),
      ],
    };
  });
  return { bm25: construireIndexBm25(documents), fiches: new Map(Object.entries(fiches)) };
}
