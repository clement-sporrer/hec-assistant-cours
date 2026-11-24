import { termesDeRequete } from "@/server/moteur/pertinence/lexique/expansion";
import { MOTS_VIDES } from "@/server/moteur/pertinence/lexique/mots-vides";
import { racine } from "@/server/moteur/pertinence/lexique/racines";
import { termesDuTexte } from "@/server/moteur/pertinence/lexique/normalisation";
import { sansAccents } from "@/lib/texte/sans-accents";

const EXTRAIT_LONGUEUR_MAX = 180;
const SEPARATEUR_PHRASES = /(?<=[.!?])\s+|\n+/;
const SEPARATEUR_MOTS = /[^\p{L}\p{N}]+/u;

// Mots du sujet, tels que l'étudiant les a écrits, dont la racine figure dans le cours.
export function termesCommuns(sujet: string, texteCours: string): string[] {
  const racinesCours = new Set(termesDuTexte(texteCours).map((t) => t.racine));
  const vus = new Set<string>();
  const communs: string[] = [];
  for (const mot of sujet.split(SEPARATEUR_MOTS)) {
    const plie = sansAccents(mot);
    if (plie.length < 2 || MOTS_VIDES.has(plie) || vus.has(plie)) continue;
    vus.add(plie);
    if (racinesCours.has(racine(plie))) communs.push(mot.toLowerCase());
  }
  return communs;
}

const tronquer = (phrase: string) => {
  if (phrase.length <= EXTRAIT_LONGUEUR_MAX) return phrase;
  const coupe = phrase.slice(0, EXTRAIT_LONGUEUR_MAX);
  return `${coupe.slice(0, coupe.lastIndexOf(" "))}…`;
};

// La phrase de la description qui contient le plus de termes distincts du sujet (synonymes compris).
export function meilleurExtrait(sujet: string, description: string): string | null {
  const voulues = new Set(termesDeRequete(sujet).map((t) => t.racine));
  let meilleure: { phrase: string; nombre: number } | null = null;
  for (const brute of description.split(SEPARATEUR_PHRASES)) {
    const phrase = brute.trim();
    if (phrase === "") continue;
    const nombre = new Set(
      termesDuTexte(phrase)
        .map((t) => t.racine)
        .filter((r) => voulues.has(r)),
    ).size;
    if (nombre > (meilleure?.nombre ?? 0)) meilleure = { phrase, nombre };
  }
  return meilleure ? tronquer(meilleure.phrase) : null;
}
