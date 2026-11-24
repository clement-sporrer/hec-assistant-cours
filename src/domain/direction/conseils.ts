import { z } from "zod";
import { programmeSchema } from "@/domain/etudiant/profil";

export const TITRE_CONSEILS_MAX = 120;
export const TEXTE_CONSEILS_MAX = 6000;
export const TITRE_CONSEILS_PAR_DEFAUT = "Recommandations de la direction";

// Ce que la direction saisit pour un programme (portée : les trois programmes IA partagent la leur).
export const conseilsSaisieSchema = z.object({
  programme: programmeSchema,
  titre: z.string().trim().min(1, "Donnez un titre.").max(TITRE_CONSEILS_MAX),
  texte: z
    .string()
    .trim()
    .min(1, "Le texte est vide.")
    .max(TEXTE_CONSEILS_MAX, `Le texte dépasse ${TEXTE_CONSEILS_MAX} caractères.`),
});

export const conseilsSchema = conseilsSaisieSchema.extend({ mis_a_jour_le: z.string() });

export type ConseilsSaisie = z.infer<typeof conseilsSaisieSchema>;
export type Conseils = z.infer<typeof conseilsSchema>;

// Le texte mis en forme pour l'étudiant : paragraphes, listes de cours, liens.
export type SegmentConseils =
  | { genre: "texte"; texte: string }
  | { genre: "cours"; texte: string }
  | { genre: "lien"; texte: string; url: string };

export type BlocConseils =
  | { genre: "paragraphe"; segments: SegmentConseils[] }
  | { genre: "liste"; elements: SegmentConseils[][] };
