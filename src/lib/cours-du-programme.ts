import type { Cheminement } from "@/domain/catalogue";
import { aUnCheminement, type Programme } from "@/domain/etudiant/profil";
import type { CoursReferentiel } from "@/domain/etudiant/recommandation";

// Filtre d'affichage seulement : quels cours montrer à cocher, aucune décision de recommandation.

export interface CoursAffiche extends CoursReferentiel {
  categorie: string;
}

// Cours du programme choisi, avec leur catégorie dans ce programme ; à la M. Sc., ceux du cheminement.
export function coursDuProgramme(
  cours: CoursReferentiel[],
  programme: Programme,
  cheminement: Cheminement | null,
): CoursAffiche[] {
  return cours.flatMap((c) => {
    const categorie = c.categories[programme];
    if (!categorie) return [];
    if (aUnCheminement(programme) && c.cheminement !== null && c.cheminement !== cheminement)
      return [];
    return [{ ...c, categorie }];
  });
}

// Une seule ligne par cours : la version anglaise (code en A) disparaît quand la française existe.
export function uneLigneParCours<T extends CoursReferentiel>(cours: T[]): T[] {
  const codes = new Set(cours.map((c) => c.code));
  return cours.filter((c) => !(c.code.endsWith("A") && codes.has(c.code.slice(0, -1))));
}

// Identifiant de la version anglaise d'un cours, si elle existe dans la liste.
export const varianteAnglaise = (cours: CoursReferentiel, liste: CoursReferentiel[]) =>
  liste.find((v) => v.code === `${cours.code}A`)?.id;
