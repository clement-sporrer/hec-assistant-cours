import type { Cheminement } from "@/domain/catalogue";
import { aUnCheminement, type Programme } from "@/domain/etudiant/profil";
import type { CoursReferentiel } from "@/domain/etudiant/recommandation";
import { codeAnglais } from "@/data/codes-cours";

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

// Identifiant de la version anglaise d'un cours, si elle existe dans la liste.
export const varianteAnglaise = (cours: CoursReferentiel, liste: CoursReferentiel[]) =>
  liste.find((v) => v.code === codeAnglais(cours.code))?.id;
