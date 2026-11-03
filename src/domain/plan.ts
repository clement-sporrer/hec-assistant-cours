import { z } from "zod";
import { SESSION_ID } from "@/domain/horaires";
import { preferencesSchema } from "@/domain/preferences";
import { profilSchema } from "@/domain/profil";
import type { CoursBilan } from "@/domain/bilan";

// Plan jusqu'à la fin des cours : une session après l'autre, chacune remplie par le moteur avec ce que l'étudiant aura
// fait avant. Au-delà des sessions publiées, l'offre reprend celle de la même saison (hypothèse affichée).

export const planDemandeSchema = z.object({
  profil: profilSchema,
  preferences: preferencesSchema,
  session_depart: SESSION_ID,
  // Beaucoup d'étudiants ne suivent pas de cours l'été : à l'étudiant de le dire.
  est_ete_inclus: z.boolean(),
});

export type PlanDemande = z.infer<typeof planDemandeSchema>;

export interface SessionPlanifiee {
  id: string;
  libelle: string;
  cours: CoursBilan[];
  // Horaire repris d'une session antérieure de même saison : une hypothèse, pas une offre publiée.
  est_horaire_simule: boolean;
  // Pourquoi la session reste vide, quand c'est le cas.
  raison_vide: string | null;
}

export interface ReportCours {
  code: string;
  titre: string;
  // Sessions de plus avant la fin des cours si ce cours est reporté ; null si le plan ne finit plus.
  sessions_de_plus: number | null;
}

export interface Plan {
  sessions: SessionPlanifiee[];
  // Dernière session de cours ; null si le plan ne finit pas dans l'horizon.
  fin_des_cours: { id: string; libelle: string } | null;
  // Crédits encore gardés pour le mémoire, le projet ou le stage une fois les cours finis.
  credits_activite_restants: number;
  // Crédits encore exigés que l'outil ne sait pas combler : cours absents des pages officielles (ex. spécialisations du B.A.A.).
  credits_sans_cours_connus: number;
  // Pour chaque cours de la première session : ce que coûterait de le reporter.
  reports: ReportCours[];
  hypotheses: string[];
}
