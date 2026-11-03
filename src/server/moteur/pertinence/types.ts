// Ce que la recherche par intérêt dit d'un cours pour un sujet donné.
export interface PertinenceCours {
  // Entre 0 et 1 : le score du cours rapporté à celui du meilleur cours du corpus pour ce sujet.
  score: number;
  // Mots du sujet de l'étudiant qui figurent (ou dont une forme voisine figure) dans le cours.
  termes: string[];
  // Phrase de la description qui recoupe le mieux le sujet, telle que publiée ; null si aucune.
  extrait: string | null;
}

export interface PertinenceInterets {
  texte: string;
  // Cours dont le score dépasse zéro, par numéro de cours.
  parCode: ReadonlyMap<string, PertinenceCours>;
  // Numéros de cours dont une description publique existe : les autres ne peuvent pas être comparés au sujet.
  codesDecrits: ReadonlySet<string>;
}
