import { z } from "zod";
import type { Cheminement, Langue, Saison } from "@/domain/catalogue";
import { preferencesSchema, type Preferences } from "@/domain/etudiant/preferences";
import { profilSchema, type Programme } from "@/domain/etudiant/profil";
import { SESSION_ID } from "@/domain/horaires";

export const requeteSchema = z.object({
  session_cible: SESSION_ID,
  profil: profilSchema,
  preferences: preferencesSchema,
});

export type Requete = z.infer<typeof requeteSchema>;

// Un horaire ajusté à la main : la même requête, le rang de l'horaire de départ et les groupes retenus.
const MAX_GROUPES_AJUSTES = 12;
export const demandeAjustementSchema = z.object({
  requete: requeteSchema,
  rang: z.number().int().min(1),
  groupes: z.array(z.string().min(1).max(80)).min(1).max(MAX_GROUPES_AJUSTES),
});

export type DemandeAjustement = z.infer<typeof demandeAjustementSchema>;

export interface SessionResolue {
  id: string;
  libelle: string;
  saison: Saison;
  // Vrai quand l'horaire est repris de la dernière session de même saison publiée.
  est_horaire_simule: boolean;
  session_source: { id: string; libelle: string };
}

export interface SeanceProposee {
  jour_iso: number;
  debut: string;
  fin: string;
}

// Un groupe d'un cours proposé, et ce qu'il deviendrait s'il remplaçait le groupe choisi dans l'horaire.
// « chevauche » nomme les cours de l'horaire qu'il recouvre ; « indisponible » touche une indisponibilité.
const ETATS_GROUPE = ["choisi", "possible", "chevauche", "indisponible"] as const;
export type EtatGroupe = (typeof ETATS_GROUPE)[number];

export interface GroupeDuCours {
  id: string;
  numero: string | null;
  seances: SeanceProposee[];
  lieu: string | null;
  // Places publiées ; null pour un horaire sans données officielles.
  places: { restantes: number; capacite: number; est_liste_attente: boolean } | null;
  etat: EtatGroupe;
  // Codes des cours de l'horaire recouverts (état « chevauche »).
  conflits: string[];
  // Préférences souples que ce groupe ne respecte pas (créneau à éviter).
  remarques: string[];
}

export interface CoursPropose {
  id: string;
  code: string;
  titre: string;
  credits: number | null;
  categorie: string;
  langue: Langue | null;
  groupe: string | null;
  groupe_id: string;
  lieu: string | null;
  seances: SeanceProposee[];
  // Tous les groupes du cours cette session, le choisi compris, pour changer de groupe sans relancer.
  groupes: GroupeDuCours[];
  raisons: string[];
  // Préférences souples que ce cours ne respecte pas (ex. créneau à éviter).
  remarques: string[];
  // Cours offert une seule saison par an : ce que coûte un report. null pour les autres cours.
  alerte_report: string | null;
}

// Un cours qui entre dans un horaire valide sans figurer dans ceux proposés : l'étudiant peut le prendre.
export interface CoursEchangeable {
  id: string;
  code: string;
  titre: string;
  categorie: string;
  langue: Langue | null;
  // Les séances du cours dans le meilleur horaire où il figure.
  seances: SeanceProposee[];
  alerte_report: string | null;
}

export interface Scenario {
  rang: number;
  score: number;
  cours: CoursPropose[];
  // null si au moins un cours a des crédits inconnus dans la BD.
  credits_total: number | null;
  // Crédits que ce scénario ajoute à chaque bloc (clé : id du bloc de ContexteEtudiant.blocs).
  credits_par_bloc: Record<string, number>;
}

// Un bloc de crédits du programme et ce que l'étudiant y a déjà fait.
export interface BlocProgression {
  id: string;
  nom: string;
  credits_min: number;
  // null quand le programme ne publie pas de maximum.
  credits_max: number | null;
  credits_faits: number;
  // Bloc de cours obligatoires (ou de préparation exigée) ; sinon, un bloc à option.
  est_obligatoire: boolean;
}

// Une contrainte qui empêche l'horaire demandé, avec les cours qu'elle retient.
export interface Blocage {
  cause: string;
  // Une ligne par cours ou paire de cours en cause, avec ce qui les retient.
  details: string[];
  // Vrai quand lever cette seule contrainte suffit à obtenir l'horaire demandé.
  est_decisif: boolean;
}

export interface Ajustement {
  libelle: string;
  preferences: Preferences;
}

// Parcours recommandé par le programme : affiché comme repère, sans effet sur le choix.
export interface EtapeParcours {
  ordre: number;
  trimestre: string;
  cours: { code: string; titre: string; est_fait: boolean }[];
}

// Ce que l'étudiant doit savoir en plus des scénarios.
export interface ContexteEtudiant {
  parcours_conseille: EtapeParcours[] | null;
  blocs: BlocProgression[];
  // Vrai quand des crédits inconnus de la BD sont supposés dans le bilan des blocs.
  est_credits_presumes: boolean;
}

export type Reponse =
  | {
      statut: "scenarios_disponibles";
      session: SessionResolue;
      programme: Programme;
      cheminement: Cheminement | null;
      scenarios: Scenario[];
      // Les autres cours qui entrent dans un horaire valide, les mieux classés d'abord.
      autres_cours: CoursEchangeable[];
      // Pourquoi les scénarios ont moins de cours que demandé ; vide quand le nombre est atteint.
      limites: Blocage[];
      avertissements: string[];
      contexte: ContexteEtudiant;
    }
  | {
      statut: "aucune_solution";
      session: SessionResolue;
      programme: Programme;
      cheminement: Cheminement | null;
      // Contraintes décisives d'abord.
      blocages: Blocage[];
      ajustements: Ajustement[];
      contexte: ContexteEtudiant;
    }
  | { statut: "erreur"; message: string };

export interface CoursReferentiel {
  id: string;
  code: string;
  titre: string;
  // Catégorie du cours dans chaque programme où il figure ; absent = hors du programme.
  categories: Record<Programme, string>;
  cheminement: Cheminement | null;
}

// Session proposée à l'étudiant, et d'où vient son horaire.
export interface SessionReferentiel {
  id: string;
  libelle: string;
  // Faux quand l'horaire est repris d'une session antérieure de même saison.
  est_horaire_officiel: boolean;
  // Session dont l'horaire est repris ; null si aucun horaire n'existe pour cette saison.
  source_libelle: string | null;
}

// Famille d'intérêts qui a assez de cours dans le programme de l'étudiant pour lui être proposée.
export interface FamilleReferentiel {
  id: string;
  libelle: string;
  nombre_cours: number;
}

export interface Referentiel {
  version_programme: string;
  sessions: SessionReferentiel[];
  // Familles d'intérêts proposées pour ce programme ; vide tant que les descriptions ne sont pas lues.
  familles: FamilleReferentiel[];
  cours: CoursReferentiel[];
}
