import { z } from "zod";
import { cheminementSchema, type Cheminement } from "@/domain/catalogue";
import { preferencesInitiales, preferencesSchema, type Preferences } from "@/domain/preferences";
import {
  anneeAdmissionSchema,
  estProgrammeIa,
  programmeSchema,
  SAISONS_ENTREE,
  type Programme,
  type SaisonEntree,
} from "@/domain/profil";
import type { Requete } from "@/domain/recommandation";

// État du formulaire : la session et le cheminement restent vides tant que l'étudiant ne les a pas choisis.
export interface Brouillon {
  session_cible: string | null;
  programme: Programme;
  cheminement: Cheminement | null;
  // Parcours d'un programme officiel qui en publie plusieurs.
  parcours: string | null;
  // Choisit la version du programme ; obligatoire pour lancer une recherche.
  annee_admission: number | null;
  saison_entree: SaisonEntree | null;
  est_preparation_exigee: boolean;
  cours_reussis: string[];
  // Sans relevé, l'étudiant coche ses cours lui-même ; reste local, jamais envoyé au moteur.
  est_sans_releve: boolean;
  preferences: Preferences;
}

// Relit un brouillon gardé dans l'onglet : une forme inattendue (ancienne version) est ignorée.
export const brouillonSchema: z.ZodType<Brouillon> = z.object({
  session_cible: z
    .string()
    .regex(/^[AHE]\d{4}$/)
    .nullable(),
  programme: programmeSchema,
  cheminement: cheminementSchema.nullable(),
  parcours: z.string().max(200).nullable(),
  annee_admission: anneeAdmissionSchema.nullable(),
  saison_entree: z.enum(SAISONS_ENTREE).nullable(),
  est_preparation_exigee: z.boolean(),
  cours_reussis: z.array(z.string().max(20)).max(60),
  est_sans_releve: z.boolean(),
  preferences: preferencesSchema,
});

export const brouillonInitial = (): Brouillon => ({
  session_cible: null,
  programme: "msc",
  cheminement: null,
  parcours: null,
  annee_admission: null,
  saison_entree: null,
  est_preparation_exigee: false,
  cours_reussis: [],
  est_sans_releve: false,
  preferences: preferencesInitiales(),
});

export const brouillonDepuis = (requete: Requete): Brouillon => ({
  session_cible: requete.session_cible,
  ...requete.profil,
  // Des cours déjà cochés restent visibles et modifiables.
  est_sans_releve: requete.profil.cours_reussis.length > 0,
  preferences: requete.preferences,
});

// parcoursProposes : parcours publiés par le programme choisi ; l'étudiant en choisit un s'il y en a plusieurs.
export function champsManquants(brouillon: Brouillon, parcoursProposes: string[] = []): string[] {
  const manque: string[] = [];
  if (!brouillon.session_cible) manque.push("la session visée");
  if (brouillon.programme === "msc" && !brouillon.cheminement) manque.push("votre cheminement");
  if (brouillon.annee_admission === null) manque.push("votre année d'admission");
  if (parcoursProposes.length > 1 && !parcoursProposes.includes(brouillon.parcours ?? ""))
    manque.push("votre parcours");
  return manque;
}

export function versRequete(brouillon: Brouillon, parcoursProposes: string[] = []): Requete | null {
  if (champsManquants(brouillon, parcoursProposes).length > 0 || !brouillon.session_cible)
    return null;
  // Cheminement, parcours type et préparation 20712 n'existent qu'à la M. Sc.
  const estMsc = brouillon.programme === "msc";
  return {
    session_cible: brouillon.session_cible,
    profil: {
      programme: brouillon.programme,
      cheminement: estMsc ? brouillon.cheminement : null,
      parcours: estProgrammeIa(brouillon.programme) ? null : brouillon.parcours,
      annee_admission: brouillon.annee_admission,
      saison_entree: estMsc ? brouillon.saison_entree : null,
      est_preparation_exigee: estMsc && brouillon.est_preparation_exigee,
      cours_reussis: brouillon.cours_reussis,
    },
    preferences: brouillon.preferences,
  };
}
