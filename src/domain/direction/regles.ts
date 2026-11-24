import { z } from "zod";
import { estProgrammeIa, programmeSchema, type Programme } from "@/domain/etudiant/profil";

// Règles du programme : gérées par la direction, appliquées par-dessus le catalogue, modifiables à tout moment.
// Elles ne vivent ni dans le catalogue (BD académique) ni côté étudiant.

// prealable : le cours requis doit être réussi avant (pas la même session).
// concomitant : le cours requis doit être réussi avant ou suivi la même session.
export const TYPES_REGLE = ["prealable", "concomitant"] as const;
// toujours : s'applique à tous ; preparation_exigee : seulement si la lettre d'admission exige 20712.
export const CONDITIONS_REGLE = ["toujours", "preparation_exigee"] as const;

// Portée d'une règle : le programme qu'elle vise. Les trois programmes en intelligence d'affaires partagent leurs cours
// et leur direction : une seule portée pour eux.
export const PORTEE_IA = "intelligence-affaires";
export const porteeDuProgramme = (programme: Programme) =>
  estProgrammeIa(programme) ? PORTEE_IA : programme;
const porteeSchema = programmeSchema;

// Note d'une règle de la direction qui ne sert qu'à désactiver un préalable officiel.
export const NOTE_DESACTIVATION = "Préalable officiel désactivé par la direction";

export const CODE_COURS = z.string().regex(/^\d{5}A?$/, "Code de cours attendu (ex. 60701)");
// « 60600 ou 60602 ou 60619 » : le requis plus au plus 4 autres cours qui le remplacent.
export const ALTERNATIVES_MAX = 4;
// Autres cours qui satisfont la règle à la place du requis. Deux règles sur un même cours s'additionnent (et),
// les alternatives d'une règle se remplacent (ou).
const alternativesSchema = z.array(CODE_COURS).max(ALTERNATIVES_MAX).default([]);

export const regleSaisieSchema = z
  .object({
    programme: porteeSchema,
    type: z.enum(TYPES_REGLE),
    cours: CODE_COURS,
    requis: CODE_COURS,
    alternatives: alternativesSchema,
    condition: z.enum(CONDITIONS_REGLE),
    note: z.string().trim().max(300).nullable(),
  })
  .refine(
    (r) => ![r.requis, ...r.alternatives].includes(r.cours),
    "Un cours ne peut pas être son propre préalable",
  )
  .refine(
    (r) => new Set([r.requis, ...r.alternatives]).size === r.alternatives.length + 1,
    "Un même cours est cité deux fois dans la règle",
  );

const regleSchema = z.object({
  id: z.string().uuid(),
  // Absente des règles enregistrées avant le 3 nov. 2026, toutes saisies pour les programmes IA.
  programme: porteeSchema.default(PORTEE_IA),
  type: z.enum(TYPES_REGLE),
  cours: CODE_COURS,
  requis: CODE_COURS,
  alternatives: alternativesSchema,
  condition: z.enum(CONDITIONS_REGLE),
  note: z.string().max(300).nullable(),
  est_active: z.boolean(),
  mis_a_jour_le: z.string(),
});

export const reglesProgrammeSchema = z.object({ regles: z.array(regleSchema) });

export type TypeRegle = (typeof TYPES_REGLE)[number];
export type ConditionRegle = (typeof CONDITIONS_REGLE)[number];
export type RegleSaisie = z.infer<typeof regleSaisieSchema>;
// Cours qui satisfont une règle : le requis ou l'une de ses alternatives.
// Même lien entre deux cours : une règle de la direction sur ce lien remplace la règle officielle.
export const memeLien = (a: Regle, b: Regle) =>
  a.cours === b.cours && a.type === b.type && a.requis === b.requis;

export const coursSatisfaisant = (regle: Pick<Regle, "requis" | "alternatives">) => [
  regle.requis,
  ...regle.alternatives,
];
export type Regle = z.infer<typeof regleSchema>;
