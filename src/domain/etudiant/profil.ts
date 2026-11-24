import { z } from "zod";
import { cheminementSchema } from "@/domain/catalogue";

export const SAISONS_ENTREE = ["automne", "hiver"] as const;

// Année d'admission : choisit la version du programme dont l'étudiant suit la structure.
const ANNEE_ADMISSION_MIN = 2015;
const ANNEE_ADMISSION_MAX = 2030;
export const anneeAdmissionSchema = z
  .number()
  .int()
  .min(ANNEE_ADMISSION_MIN)
  .max(ANNEE_ADMISSION_MAX);

// Programmes en intelligence d'affaires : la M. Sc. et ses deux portes d'entrée plus courtes, servis par le classeur.
export const PROGRAMMES = ["msc", "dess", "microprogramme"] as const;
// Tout autre programme de HEC : l'identifiant de sa page officielle (data/clean/programmes/index.json).
export const programmeSchema = z.string().regex(/^[a-z0-9-]{2,120}$/, "Programme inconnu");
export const estProgrammeIa = (programme: string): programme is ProgrammeIa =>
  (PROGRAMMES as readonly string[]).includes(programme);

// Seule la M. Sc. en intelligence d'affaires a un cheminement (mémoire ou projet), une saison d'entrée et la
// préparation 20712 ; tout ce qui en dépend passe par ce prédicat.
export const aUnCheminement = (programme: string) => programme === "msc";

export const profilSchema = z
  .object({
    programme: programmeSchema,
    // Mémoire ou projet supervisé : n'existe qu'à la M. Sc. en intelligence d'affaires.
    cheminement: cheminementSchema.nullable(),
    // Parcours publié par un autre programme (« Mémoire », « Finance ») ; null s'il n'en a pas.
    parcours: z.string().max(200).nullable().default(null),
    // null : inconnue ; le moteur garde alors la version par défaut et le dit.
    annee_admission: anneeAdmissionSchema.nullable().default(null),
    // Choisit le parcours type (ordre conseillé) ; null = pas de bonus de progression.
    saison_entree: z.enum(SAISONS_ENTREE).nullable(),
    // Cours de préparation 20712 exigé dans la lettre d'admission.
    est_preparation_exigee: z.boolean(),
    // Identifiants de cours du catalogue déjà réussis ou en cours.
    cours_reussis: z.array(z.string().max(20)).max(60),
  })
  .refine(
    (p) => !aUnCheminement(p.programme) || p.cheminement !== null,
    "Choisissez votre cheminement de M. Sc.",
  );

export type Profil = z.infer<typeof profilSchema>;
export type SaisonEntree = (typeof SAISONS_ENTREE)[number];
export type ProgrammeIa = (typeof PROGRAMMES)[number];
export type Programme = string;
