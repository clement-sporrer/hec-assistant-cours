import { z } from "zod";
import { programmeSchema } from "@/domain/profil";
import { SESSION_ID } from "@/domain/horaires";
import { requeteSchema } from "@/domain/recommandation";

// Trace anonyme d'une recherche, gardée 12 mois pour le tableau de bord de la direction.
// Ni relevé, ni cours réussis, ni préférences horaires, ni adresse IP : seulement ce que la direction doit voir.
export const STATUTS_TRACES = ["scenarios_disponibles", "aucune_solution", "erreur"] as const;
export const DUREE_CONSERVATION_MOIS = 12;

// Bornes de la durée « arrivée (bienvenue) → premier horaire » : au-delà, la mesure est écartée (onglet laissé
// ouvert, horloge de l'appareil fausse, etc.), jamais corrigée.
export const DUREE_PREMIER_HORAIRE_MIN = 5;
export const DUREE_PREMIER_HORAIRE_MAX = 7200;

export const estDureePremierHoraireValide = (duree: number): boolean =>
  Number.isInteger(duree) &&
  duree >= DUREE_PREMIER_HORAIRE_MIN &&
  duree <= DUREE_PREMIER_HORAIRE_MAX;

// null quand la durée est absente ou hors bornes : jamais corrigée, jamais devinée.
export const normaliserDureePremierHoraire = (duree: number | null | undefined): number | null =>
  duree !== null && duree !== undefined && estDureePremierHoraireValide(duree) ? duree : null;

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
  // Arrivée (écran de bienvenue) au premier horaire, en secondes entières ; null hors bornes, sans mesure,
  // ou pour un étudiant qui revient avec un dossier déjà enregistré. Optionnel à la lecture : tolère l'absence
  // de la colonne quand la migration n'est pas encore appliquée en production.
  duree_premier_horaire_s: z
    .number()
    .int()
    .min(DUREE_PREMIER_HORAIRE_MIN)
    .max(DUREE_PREMIER_HORAIRE_MAX)
    .nullable()
    .optional()
    .transform((v) => v ?? null),
});

export type TraceRecherche = z.infer<typeof traceRechercheSchema>;

// La requête de recherche, augmentée de la mesure facultative du navigateur : jamais vue par le moteur de
// décision, seulement par la trace anonyme (voir construireTrace).
export const requeteMesureeSchema = requeteSchema.extend({
  duree_premier_horaire_s: z.number().int().nullable().optional(),
});

export type RequeteMesuree = z.infer<typeof requeteMesureeSchema>;

// Clic anonyme « J'ai gardé ce scénario » : la mesure d'adoption. Ni dossier, ni cours, ni identifiant.
export const RANG_SCENARIO_MAX = 3;
export const scenarioGardeSaisieSchema = z.object({
  programme: programmeSchema,
  session_cible: SESSION_ID,
  rang: z.number().int().min(1).max(RANG_SCENARIO_MAX),
});
export const scenarioGardeSchema = scenarioGardeSaisieSchema.extend({ survenue_le: z.string() });
export type ScenarioGarde = z.infer<typeof scenarioGardeSchema>;

// Un profil créé sur un appareil : compte les utilisateurs sans rien garder d'eux, sauf leur programme.
export const profilCreeSaisieSchema = z.object({ programme: programmeSchema });
export const profilCreeSchema = profilCreeSaisieSchema.extend({ survenue_le: z.string() });
export type ProfilCree = z.infer<typeof profilCreeSchema>;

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
  // Clics « J'ai gardé ce scénario » sur la période.
  scenarios_gardes: number;
  // Profils créés sur un appareil pendant la période : le nombre d'utilisateurs, sans les identifier.
  // null quand le compte n'a pas pu être lu.
  profils_crees: number | null;
  // Recherches où une règle a retenu un cours dont le préalable manquait : une erreur d'inscription évitée.
  prealables_evites: number;
  // Médiane de l'arrivée (bienvenue) au premier horaire sur les mesures valides de la période ; null sans mesure.
  duree_premier_horaire_mediane_s: number | null;
  // Nombre de premières visites mesurées dans la période (dénominateur de la médiane).
  duree_premier_horaire_mesures: number;
  par_programme: Compte[];
  par_session: Compte[];
  cours_proposes: Compte[];
  cours_retenus_par_regles: Compte[];
  causes_decisives: Compte[];
}

// Rapport d'une session, que la direction transmet : demande, places publiées, règles et blocages.
export const rapportSessionSchema = z.object({
  session_id: SESSION_ID,
  // Programme de la direction qui consulte ; « msc » couvre les trois programmes en intelligence d'affaires.
  programme: programmeSchema.default("msc"),
});

export interface DemandeCours {
  code: string;
  titre: string | null;
  // Recherches où le cours figure dans au moins un scénario. Un étudiant peut chercher plusieurs fois.
  recherches: number;
  // Somme des capacités publiées des groupes de la session ; null si HEC n'a publié aucune capacité.
  places: number | null;
  groupes: number;
  // Groupes en liste d'attente : complets, leur capacité n'est plus publiée.
  groupes_complets: number;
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
  scenarios_gardes: number;
  prealables_evites: number;
  demande: DemandeCours[];
  cours_retenus_par_regles: Compte[];
  causes_decisives: Compte[];
  // Date de la photo des places publiées par HEC ; null sans données officielles.
  places_relevees_le: string | null;
}
