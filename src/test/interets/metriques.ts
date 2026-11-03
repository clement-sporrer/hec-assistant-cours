// Métriques de classement sur des pertinences binaires.
export interface MesureRequete {
  rappel5: number;
  rappel10: number;
  rr: number;
  ndcg10: number;
}

export function mesurer(classement: string[], pertinents: Set<string>): MesureRequete {
  const rang = (n: number) => classement.slice(0, n);
  const trouves = (n: number) => rang(n).filter((id) => pertinents.has(id)).length;
  const premier = classement.findIndex((id) => pertinents.has(id));
  const dcg = rang(10).reduce(
    (somme, id, i) => somme + (pertinents.has(id) ? 1 / Math.log2(i + 2) : 0),
    0,
  );
  const ideal = Array.from(
    { length: Math.min(10, pertinents.size) },
    (_, i) => 1 / Math.log2(i + 2),
  ).reduce((somme, x) => somme + x, 0);
  return {
    // Rappel plafonné : si plus de 5 cours sont pertinents, 5 trouvés valent 100 %.
    rappel5: trouves(5) / Math.min(5, pertinents.size),
    rappel10: trouves(10) / Math.min(10, pertinents.size),
    rr: premier === -1 ? 0 : 1 / (premier + 1),
    ndcg10: ideal === 0 ? 0 : dcg / ideal,
  };
}

export const moyenne = (valeurs: number[]) =>
  valeurs.length === 0 ? 0 : valeurs.reduce((somme, v) => somme + v, 0) / valeurs.length;
