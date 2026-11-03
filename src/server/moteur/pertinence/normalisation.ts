import { MOTS_VIDES } from "@/server/moteur/pertinence/mots-vides";
import { racine } from "@/server/moteur/pertinence/racines";

const ACCENTS = /[̀-ͯ]/g;
const NON_ALPHANUMERIQUE = /[^a-z0-9]+/;
const LONGUEUR_MOT_MIN = 2;

export interface Terme {
  // Racine servant à l'appariement.
  racine: string;
  // Mot tel qu'écrit dans le texte (sans accents), pour l'expliquer à l'étudiant.
  mot: string;
}

// Minuscules, sans accents, œ et æ dépliés : « Données » et « donnees » sont le même mot.
export const sansAccents = (texte: string): string =>
  texte.toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(ACCENTS, "");

export function termesDuTexte(texte: string): Terme[] {
  return sansAccents(texte)
    .split(NON_ALPHANUMERIQUE)
    .filter((mot) => mot.length >= LONGUEUR_MOT_MIN && !MOTS_VIDES.has(mot))
    .map((mot) => ({ mot, racine: racine(mot) }));
}
