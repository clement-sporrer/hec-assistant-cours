import type { Saison } from "@/domain/catalogue";
import type { BlocProgression } from "@/domain/etudiant/recommandation";

// « Où j'en suis » : ce que le moteur sait du dossier, sans session visée.

export interface CoursBilan {
  code: string;
  titre: string;
  credits: number | null;
}

export interface CoursRare extends CoursBilan {
  // Seule saison où le cours est donné : le reporter, c'est attendre un an.
  saison: Saison;
  // Un obligatoire rare se planifie ; une option rare n'est qu'un choix parmi d'autres.
  est_obligatoire: boolean;
}

export interface CoursDebloquant extends CoursBilan {
  // Cours qui exigent celui-ci comme préalable et ne sont pas encore faits.
  debloque: CoursBilan[];
}

export interface CoursFait extends CoursBilan {
  // Faux quand le cours ne figure pas dans le programme de l'étudiant : il est fait, mais ne compte dans aucun bloc.
  est_au_programme: boolean;
}

export interface CreditsBilan {
  total: number;
  faits: number;
  // Gardés pour une activité pas encore faite (mémoire, projet supervisé, stage).
  reserves: number;
  // Crédits de cours encore à faire.
  restants: number;
}

export interface BilanProgramme {
  version: string;
  // Faux quand l'étudiant a été admis une autre année : un cours « à faire » ici peut ne pas l'être dans sa grille.
  est_version_admission: boolean;
  // null quand le programme ne publie pas son total.
  credits: CreditsBilan | null;
  blocs: BlocProgression[];
  // Les cours que l'étudiant a déclarés faits et que le catalogue connaît, par numéro de cours.
  cours_faits: CoursFait[];
  obligatoires_restants: CoursBilan[];
  rares: CoursRare[];
  debloquants: CoursDebloquant[];
  // Vrai quand un crédit inconnu est supposé dans ce bilan.
  est_credits_presumes: boolean;
}
