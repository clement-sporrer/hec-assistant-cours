import { z } from "zod";

// Règles du programme : gérées par la direction, appliquées par-dessus le catalogue, modifiables à tout moment.
// Elles ne vivent ni dans le catalogue (BD académique) ni côté étudiant.

// prealable : le cours requis doit être réussi avant (pas la même session).
// concomitant : le cours requis doit être réussi avant ou suivi la même session.
export const TYPES_REGLE = ["prealable", "concomitant"] as const;
// toujours : s'applique à tous ; preparation_exigee : seulement si la lettre d'admission exige 20712.
export const CONDITIONS_REGLE = ["toujours", "preparation_exigee"] as const;

const CODE_COURS = z.string().regex(/^\d{5}A?$/, "Code de cours attendu (ex. 60701)");

export const regleSaisieSchema = z
  .object({
    type: z.enum(TYPES_REGLE),
    cours: CODE_COURS,
    requis: CODE_COURS,
    condition: z.enum(CONDITIONS_REGLE),
    note: z.string().trim().max(300).nullable(),
  })
  .refine((r) => r.cours !== r.requis, "Un cours ne peut pas être son propre préalable");

export const regleSchema = z.object({
  id: z.string().uuid(),
  type: z.enum(TYPES_REGLE),
  cours: CODE_COURS,
  requis: CODE_COURS,
  condition: z.enum(CONDITIONS_REGLE),
  note: z.string().max(300).nullable(),
  est_active: z.boolean(),
  mis_a_jour_le: z.string(),
});

export const reglesProgrammeSchema = z.object({ regles: z.array(regleSchema) });

export type TypeRegle = (typeof TYPES_REGLE)[number];
export type ConditionRegle = (typeof CONDITIONS_REGLE)[number];
export type RegleSaisie = z.infer<typeof regleSaisieSchema>;
export type Regle = z.infer<typeof regleSchema>;
export type ReglesProgramme = z.infer<typeof reglesProgrammeSchema>;
