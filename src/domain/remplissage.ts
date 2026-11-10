import { z } from "zod";
import { SESSION_ID } from "@/domain/horaires";
import { programmeSchema } from "@/domain/profil";

// Inscriptions réelles d'une session, cours par cours, d'après les places publiées par l'école.
// Ce n'est pas la demande annoncée dans Credo : c'est ce qui s'est passé.

export const remplissageDemandeSchema = z.object({
  programme: programmeSchema,
  session_id: SESSION_ID,
});

export const SIGNAUX_REMPLISSAGE = ["sature", "sous_utilise", "equilibre", "non_mesure"] as const;
export type SignalRemplissage = (typeof SIGNAUX_REMPLISSAGE)[number];

export interface RemplissageCours {
  code: string;
  titre: string | null;
  est_obligatoire: boolean;
  groupes: number;
  // Groupes en liste d'attente : complets, mais l'école n'en publie plus l'effectif.
  groupes_complets: number;
  // Inscrits et places des groupes mesurables ; null quand aucun groupe ne l'est.
  inscrits: number | null;
  places: number | null;
  signal: SignalRemplissage;
}

export interface RemplissageSession {
  session_id: string;
  // Date de la photo des places.
  releve_le: string;
  cours: RemplissageCours[];
  groupes: number;
  groupes_complets: number;
  inscrits: number;
  places: number;
}
