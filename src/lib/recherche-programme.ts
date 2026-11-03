import type { ChoixProgramme } from "@/domain/programmes";
import { ORDRE_TYPES_PROGRAMME } from "@/data/programmes";

// Filtre d'affichage seulement : quels programmes montrer pour ce que l'étudiant tape.

const sansAccents = (texte: string) =>
  texte
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const rangDuType = (type: string | null) => {
  const rang = ORDRE_TYPES_PROGRAMME.indexOf(type ?? "");
  return rang === -1 ? ORDRE_TYPES_PROGRAMME.length : rang;
};

// Chaque mot tapé doit apparaître dans le titre (« dess finance » trouve « D.E.S.S. en finance »).
export function chercherProgrammes(
  programmes: ChoixProgramme[],
  recherche: string,
  limite: number,
): ChoixProgramme[] {
  const mots = sansAccents(recherche).split(/\s+/).filter(Boolean);
  return programmes
    .filter((p) => {
      const titre = sansAccents(`${p.titre} ${p.type ?? ""}`).replace(/\./g, "");
      return mots.every((mot) => titre.includes(mot.replace(/\./g, "")));
    })
    .sort((a, b) => rangDuType(a.type) - rangDuType(b.type) || a.titre.localeCompare(b.titre))
    .slice(0, limite);
}
