// D'où vient une proximité : du sujet écrit par l'étudiant ou d'une famille d'intérêts qu'il a choisie.
export interface OriginePertinence {
  type: "sujet" | "famille";
  // Le sujet tel qu'écrit, ou le libellé de la famille.
  libelle: string;
}

// Ce que la recherche par intérêt dit d'un cours pour un sujet ou une famille.
export interface PertinenceCours {
  // Entre 0 et 1 : le score du cours rapporté à celui du meilleur cours du corpus pour cette requête.
  score: number;
  // Mots du sujet de l'étudiant qui figurent (ou dont une forme voisine figure) dans le cours. Vide pour une famille.
  termes: string[];
  // Phrase de la description qui recoupe le mieux la requête, telle que publiée ; null si aucune.
  extrait: string | null;
  origine: OriginePertinence;
}

export interface PertinenceInterets {
  // Sujet libre de l'étudiant, vide s'il n'en a pas donné.
  sujet: string;
  // Libellés des familles choisies.
  familles: string[];
  // Cours dont le score dépasse zéro, par numéro de cours ; la meilleure origine l'emporte.
  parCode: ReadonlyMap<string, PertinenceCours>;
  // Numéros de cours dont une description publique existe : les autres ne peuvent pas être comparés.
  codesDecrits: ReadonlySet<string>;
}

export const aDesCriteres = (p: PertinenceInterets): boolean =>
  p.sujet !== "" || p.familles.length > 0;

// « votre sujet « X » », « vos familles (A, B) », ou les deux.
export function decrireCriteres(p: PertinenceInterets): string {
  const morceaux = [
    ...(p.sujet === "" ? [] : [`votre sujet « ${p.sujet} »`]),
    ...(p.familles.length === 0 ? [] : [`vos familles d'intérêts (${p.familles.join(", ")})`]),
  ];
  return morceaux.join(" et ");
}
