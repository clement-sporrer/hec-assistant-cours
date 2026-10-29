import { z } from "zod";
import { cheminementSchema } from "@/domain/catalogue";

export const SAISONS_ENTREE = ["automne", "hiver"] as const;

// Programmes en intelligence d'affaires : la M. Sc. et ses deux portes d'entrée plus courtes.
export const PROGRAMMES = ["msc", "dess", "microprogramme"] as const;
export const programmeSchema = z.enum(PROGRAMMES);

export const profilSchema = z
  .object({
    programme: programmeSchema,
    // Mémoire ou projet supervisé : n'existe qu'à la M. Sc.
    cheminement: cheminementSchema.nullable(),
    // Choisit le parcours type (ordre conseillé) ; null = pas de bonus de progression.
    saison_entree: z.enum(SAISONS_ENTREE).nullable(),
    // Cours de préparation 20712 exigé dans la lettre d'admission.
    est_preparation_exigee: z.boolean(),
    // Identifiants de cours du catalogue déjà réussis ou en cours.
    cours_reussis: z.array(z.string().max(20)).max(60),
  })
  .refine(
    (p) => p.programme !== "msc" || p.cheminement !== null,
    "Choisissez votre cheminement de M. Sc.",
  );

export type Profil = z.infer<typeof profilSchema>;
export type SaisonEntree = (typeof SAISONS_ENTREE)[number];
export type Programme = (typeof PROGRAMMES)[number];
