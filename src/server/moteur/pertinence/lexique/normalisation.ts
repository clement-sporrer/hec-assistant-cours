import { MOTS_VIDES } from "@/server/moteur/pertinence/lexique/mots-vides";
import { racine } from "@/server/moteur/pertinence/lexique/racines";
import { sansAccents } from "@/lib/texte/sans-accents";

const NON_ALPHANUMERIQUE = /[^a-z0-9]+/;
const LONGUEUR_MOT_MIN = 2;

interface Terme {
  // Racine servant à l'appariement.
  racine: string;
  // Mot tel qu'écrit dans le texte (sans accents), pour l'expliquer à l'étudiant.
  mot: string;
}

export { sansAccents };

export function termesDuTexte(texte: string): Terme[] {
  return sansAccents(texte)
    .split(NON_ALPHANUMERIQUE)
    .filter((mot) => mot.length >= LONGUEUR_MOT_MIN && !MOTS_VIDES.has(mot))
    .map((mot) => ({ mot, racine: racine(mot) }));
}
