import { z } from "zod";
import { SESSION_ID } from "@/domain/horaires";
import { programmeSchema } from "@/domain/etudiant/profil";

// Inscriptions réelles d'une session, cours par cours, d'après les places publiées par l'école.
// Ce n'est pas la demande annoncée dans Credo : c'est ce qui s'est passé.

export const remplissageDemandeSchema = z.object({
  programme: programmeSchema,
  session_id: SESSION_ID,
});

const SIGNAUX_REMPLISSAGE = ["sature", "sous_utilise", "equilibre", "non_mesure"] as const;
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

export const remplissageEcoleDemandeSchema = z.object({ session_id: SESSION_ID });

// Une ligne par programme dans la vue de l'école.
export interface RemplissageProgramme {
  id: string;
  titre: string;
  type: string | null;
  cours: number;
  cours_complets: number;
  obligatoires_complets: number;
  cours_sous_moitie: number;
  inscrits: number;
  places: number;
}

// Toute l'école pour une session. Les totaux comptent chaque groupe une fois, même s'il sert plusieurs programmes ;
// les lignes par programme, elles, comptent un cours partagé dans chacun.
export interface RemplissageEcole {
  session_id: string;
  releve_le: string | null;
  programmes: RemplissageProgramme[];
  groupes: number;
  groupes_complets: number;
  // Groupes dont l'effectif est publié, et ceux remplis à moins de la moitié.
  groupes_mesures: number;
  groupes_sous_moitie: number;
  inscrits: number;
  places: number;
}
