import { z } from "zod";
import { programmeSchema } from "@/domain/profil";
import { SESSION_ID } from "@/domain/horaires";

// Trace anonyme d'une recherche, gardée 12 mois pour le tableau de bord de la direction.
// Ni relevé, ni cours réussis, ni préférences horaires, ni adresse IP : seulement ce que la direction doit voir.
export const STATUTS_TRACES = ["scenarios_disponibles", "aucune_solution", "erreur"] as const;
export const DUREE_CONSERVATION_MOIS = 12;

export const traceRechercheSchema = z.object({
  survenue_le: z.string(),
  programme: programmeSchema,
  session_cible: z.string(),
  statut: z.enum(STATUTS_TRACES),
  nombre_cours_demandes: z.number().int(),
  // Taille du meilleur scénario ; 0 sans scénario.
  nombre_cours_obtenus: z.number().int(),
  // Codes des cours présents dans au moins un scénario proposé.
  cours_proposes: z.array(z.string()),
  // Codes des cours retirés par une règle de la direction pour ce dossier.
  cours_retenus_par_regles: z.array(z.string()),
  // Contraintes décisives quand l'horaire demandé est impossible ou incomplet.
  causes_decisives: z.array(z.string()),
});

export type TraceRecherche = z.infer<typeof traceRechercheSchema>;

// Périodes proposées dans le tableau de bord, en jours.
export const PERIODES_STATISTIQUES = [7, 30, 365] as const;
export const periodeSchema = z.object({
  jours: z.union([z.literal(7), z.literal(30), z.literal(365)]),
});

export interface Compte {
  libelle: string;
  nombre: number;
}

export interface StatistiquesRecherches {
  jours: number;
  total: number;
  sans_solution: number;
  // Scénarios avec moins de cours que demandé.
  incompletes: number;
  par_programme: Compte[];
  par_session: Compte[];
  cours_proposes: Compte[];
  cours_retenus_par_regles: Compte[];
  causes_decisives: Compte[];
}

// Rapport d'une session, que la direction transmet : demande, places publiées, règles et blocages.
export const rapportSessionSchema = z.object({ session_id: SESSION_ID });

export interface DemandeCours {
  code: string;
  titre: string | null;
  // Recherches où le cours figure dans au moins un scénario. Un étudiant peut chercher plusieurs fois.
  recherches: number;
  // Somme des capacités publiées des groupes de la session ; null si HEC n'a publié aucune capacité.
  places: number | null;
  groupes: number;
}

export interface RapportSession {
  session_id: string;
  genere_le: string;
  // Bornes des recherches retenues ; null sans recherche.
  premiere_recherche: string | null;
  derniere_recherche: string | null;
  total: number;
  sans_solution: number;
  incompletes: number;
  demande: DemandeCours[];
  cours_retenus_par_regles: Compte[];
  causes_decisives: Compte[];
  // Date de la photo des places publiées par HEC ; null sans données officielles.
  places_relevees_le: string | null;
}
