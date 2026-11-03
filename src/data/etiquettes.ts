// Thèmes plus fins que les trois domaines du catalogue, attribués par l'équipe à partir des titres de cours.
// Hypothèse affichée à l'étudiant : à faire valider par la direction du programme.
// Un code vaut aussi pour sa version anglaise (suffixe A).

export interface Etiquette {
  id: string;
  libelle: string;
  codes: string[];
}

// Les thèmes ne sont pas proposés tant que la direction n'a pas étiqueté ses cours : un thème deviné
// classerait mal les cours. Les domaines du catalogue restent proposés.
export const EST_ETIQUETTES_PROPOSEES = false;

export const NOTE_ETIQUETTES =
  "Thèmes attribués par l'équipe à partir des titres de cours, pas encore validés par la direction.";

export const ETIQUETTES: Etiquette[] = [
  {
    id: "apprentissage_automatique",
    libelle: "Apprentissage automatique",
    codes: ["60600", "60629", "70611"],
  },
  { id: "langage_naturel", libelle: "Langage naturel (NLP)", codes: ["60621", "80109"] },
  {
    id: "statistique",
    libelle: "Statistique et modélisation",
    codes: ["60602", "60613", "60619", "80101", "80621"],
  },
  { id: "optimisation", libelle: "Optimisation et mégadonnées", codes: ["60607", "60629"] },
  { id: "decision", libelle: "Aide à la décision", codes: ["60615", "60622"] },
  {
    id: "marketing",
    libelle: "Analytique marketing et clients",
    codes: ["60105", "60110", "60151", "60622", "60766"],
  },
  { id: "visualisation", libelle: "Tableaux de bord et visualisation", codes: ["60701", "60771"] },
  {
    id: "donnees",
    libelle: "Gouvernance et protection des données",
    codes: ["20712", "60712", "60771"],
  },
  { id: "ia_appliquee", libelle: "Projets d'IA appliquée", codes: ["60656", "60711"] },
  { id: "ia_responsable", libelle: "IA responsable et éthique", codes: ["60712", "70630"] },
  {
    id: "transformation",
    libelle: "Transformation numérique",
    codes: ["60700", "60702"],
  },
  {
    id: "systemes",
    libelle: "Systèmes d'entreprise (ERP, CRM)",
    codes: ["60720", "60766", "60767"],
  },
  { id: "reseaux", libelle: "Analyse de réseaux", codes: ["80627"] },
  { id: "recherche", libelle: "Méthodes de recherche", codes: ["80101", "80724"] },
];

const SUFFIXE_ANGLAIS = /A$/;

export const codeDeBase = (code: string) => code.replace(SUFFIXE_ANGLAIS, "");

export const etiquettesDuCode = (code: string): Etiquette[] =>
  ETIQUETTES.filter((e) => e.codes.includes(codeDeBase(code)));
