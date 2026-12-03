import { z } from "zod";
import { CHEMINEMENTS, cheminementSchema, type Cheminement } from "@/domain/catalogue";
import { LIBELLE_CHEMINEMENT } from "@/data/libelles";
import {
  preferencesInitiales,
  preferencesSchema,
  type Preferences,
} from "@/domain/etudiant/preferences";
import {
  anneeAdmissionSchema,
  estProgrammeIa,
  programmeSchema,
  SAISONS_ENTREE,
  type Profil,
  type Programme,
  type SaisonEntree,
  aUnCheminement,
} from "@/domain/etudiant/profil";
import type { Requete } from "@/domain/etudiant/recommandation";
import { SESSION_ID } from "@/domain/horaires";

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
  session_cible: SESSION_ID.nullable(),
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

// Réglages changés depuis les résultats. Le dossier reste la seule source : des cours cochés après la recherche
// ne sont jamais remplacés par ceux de la recherche précédente.
export function avecPreferences(
  brouillon: Brouillon,
  preferences: Preferences,
  parcoursProposes: string[] = [],
): { brouillon: Brouillon; requete: Requete } | null {
  const suivant = { ...brouillon, preferences };
  const requete = versRequete(suivant, parcoursProposes);
  return requete ? { brouillon: suivant, requete } : null;
}

// Ce qui manque au dossier (gardé sur l'appareil). parcoursProposes : parcours publiés par le programme choisi ;
// l'étudiant en choisit un s'il y en a plusieurs.
export function champsManquants(brouillon: Brouillon, parcoursProposes: string[] = []): string[] {
  const manque: string[] = [];
  if (brouillon.annee_admission === null) manque.push("votre année d'admission");
  if (aUnCheminement(brouillon.programme) && !brouillon.cheminement) manque.push("votre parcours");
  if (
    !aUnCheminement(brouillon.programme) &&
    parcoursProposes.length > 1 &&
    !parcoursProposes.includes(brouillon.parcours ?? "")
  )
    manque.push("votre parcours");
  return manque;
}

// Ce qui manque pour lancer une recherche, en plus du dossier : la session visée.
export const champsManquantsSession = (brouillon: Brouillon): string[] =>
  brouillon.session_cible ? [] : ["la session visée"];

// Le profil envoyé au moteur, une fois le dossier complet ; null sinon.
export function versProfil(brouillon: Brouillon, parcoursProposes: string[] = []): Profil | null {
  if (champsManquants(brouillon, parcoursProposes).length > 0) return null;
  // Cheminement, parcours type et préparation 20712 n'existent qu'à la M. Sc.
  const estMsc = aUnCheminement(brouillon.programme);
  return {
    programme: brouillon.programme,
    cheminement: estMsc ? brouillon.cheminement : null,
    parcours: estProgrammeIa(brouillon.programme) ? null : brouillon.parcours,
    annee_admission: brouillon.annee_admission,
    saison_entree: estMsc ? brouillon.saison_entree : null,
    est_preparation_exigee: estMsc && brouillon.est_preparation_exigee,
    cours_reussis: brouillon.cours_reussis,
  };
}

export function versRequete(brouillon: Brouillon, parcoursProposes: string[] = []): Requete | null {
  const profil = versProfil(brouillon, parcoursProposes);
  if (!profil || !brouillon.session_cible) return null;
  const { preferences } = brouillon;
  return { session_cible: brouillon.session_cible, profil, preferences };
}

// Le parcours tel que l'étudiant le voit : à la M. Sc. IA, son cheminement (« Mémoire ») ; ailleurs, le parcours publié.
export const parcoursAffiche = (brouillon: Brouillon): string | null =>
  aUnCheminement(brouillon.programme)
    ? brouillon.cheminement
      ? LIBELLE_CHEMINEMENT[brouillon.cheminement]
      : null
    : brouillon.parcours;

// Choisir un parcours : à la M. Sc. IA, c'est choisir son cheminement, que lit le moteur.
export function avecParcours(brouillon: Brouillon, nom: string): Partial<Brouillon> {
  if (!aUnCheminement(brouillon.programme)) return { parcours: nom };
  const cheminement = CHEMINEMENTS.find((c) => LIBELLE_CHEMINEMENT[c] === nom) ?? null;
  return { cheminement, parcours: null };
}
