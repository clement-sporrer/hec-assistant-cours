// BM25 sur des listes de termes déjà normalisés : fonction pure, même entrée, même sortie.
export const BM25_K1 = 1.2;
export const BM25_B = 0.75;

export interface IndexBm25 {
  ids: string[];
  longueurs: number[];
  longueurMoyenne: number;
  // racine -> [position du cours, fréquence dans le cours]
  occurrences: Map<string, Array<[number, number]>>;
}

export function construireIndexBm25(documents: Array<{ id: string; termes: string[] }>): IndexBm25 {
  const occurrences = new Map<string, Array<[number, number]>>();
  documents.forEach((document, position) => {
    const frequences = new Map<string, number>();
    for (const terme of document.termes) frequences.set(terme, (frequences.get(terme) ?? 0) + 1);
    for (const [terme, frequence] of frequences) {
      const liste = occurrences.get(terme);
      if (liste) liste.push([position, frequence]);
      else occurrences.set(terme, [[position, frequence]]);
    }
  });
  const longueurs = documents.map((d) => d.termes.length);
  const total = longueurs.reduce((somme, n) => somme + n, 0);
  return {
    ids: documents.map((d) => d.id),
    longueurs,
    longueurMoyenne: documents.length > 0 ? total / documents.length : 0,
    occurrences,
  };
}

const idf = (nombreDocuments: number, frequenceDocument: number) =>
  Math.log(1 + (nombreDocuments - frequenceDocument + 0.5) / (frequenceDocument + 0.5));

// Score de chaque cours qui partage au moins un terme avec la requête ; les autres n'apparaissent pas.
// Chaque terme de la requête compte une fois, avec son poids (1 par défaut).
export function scorerBm25(
  index: IndexBm25,
  termesRequete: Array<string | { racine: string; poids: number }>,
): Map<string, number> {
  const scores = new Map<string, number>();
  const ponderes = new Map<string, number>();
  for (const t of termesRequete) {
    const [racine, poids] = typeof t === "string" ? [t, 1] : [t.racine, t.poids];
    ponderes.set(racine, Math.max(poids, ponderes.get(racine) ?? 0));
  }
  for (const [terme, poidsRequete] of ponderes) {
    const liste = index.occurrences.get(terme);
    if (!liste) continue;
    const poids = poidsRequete * idf(index.ids.length, liste.length);
    for (const [position, frequence] of liste) {
      const longueur = index.longueurs[position] ?? 0;
      const normalisation = 1 - BM25_B + BM25_B * (longueur / index.longueurMoyenne);
      const contribution =
        (poids * frequence * (BM25_K1 + 1)) / (frequence + BM25_K1 * normalisation);
      const id = index.ids[position] as string;
      scores.set(id, (scores.get(id) ?? 0) + contribution);
    }
  }
  return scores;
}
