import { z } from "zod";

// Description publique d'un cours (data/clean/descriptions-cours.json), indexée par numéro de cours.
export const CODE_COURS = /^\d{5}[A-Z]?$/;

export const ficheCoursSchema = z.object({
  titre: z.string().nullable().default(null),
  description: z.string(),
  url: z.string().url().nullable(),
});

export const descriptionsCoursSchema = z.record(z.string().regex(CODE_COURS), ficheCoursSchema);

export type FicheCours = z.infer<typeof ficheCoursSchema>;
