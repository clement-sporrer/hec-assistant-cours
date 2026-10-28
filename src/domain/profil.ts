import { z } from "zod";
import { cheminementSchema } from "@/domain/catalogue";

export const SAISONS_ENTREE = ["automne", "hiver"] as const;

export const profilSchema = z.object({
  cheminement: cheminementSchema,
  // Choisit le parcours type (ordre conseillé) ; null = pas de bonus de progression.
  saison_entree: z.enum(SAISONS_ENTREE).nullable(),
  // Cours de préparation 20712 exigé dans la lettre d'admission.
  est_preparation_exigee: z.boolean(),
  // Identifiants de cours du catalogue déjà réussis ou en cours.
  cours_reussis: z.array(z.string().max(20)).max(60),
});

export type Profil = z.infer<typeof profilSchema>;
export type SaisonEntree = (typeof SAISONS_ENTREE)[number];
