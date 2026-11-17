// Sections de l'espace direction, en deux temps : lire (ce qu'il faut décider, ce qui s'est passé, ce qui
// s'annonce, le document à transmettre), puis régler (ce que la direction dit et impose aux étudiants).
// La vue d'ensemble vient en premier : elle dit le gain avant les tableaux.
// L'offre de cours est lue directement : aucun horaire n'est à déposer.
export const SECTIONS_DIRECTION = [
  { id: "synthese", libelle: "Vue d'ensemble", groupe: "Lire" },
  { id: "inscriptions", libelle: "Inscriptions", groupe: "Lire" },
  { id: "tableau", libelle: "Demande des étudiants", groupe: "Lire" },
  { id: "rapport", libelle: "Rapport de session", groupe: "Lire" },
  { id: "conseils", libelle: "Recommandations", groupe: "Régler" },
  { id: "regles", libelle: "Règles du programme", groupe: "Régler" },
] as const;

export const GROUPES_DIRECTION = ["Lire", "Régler"] as const;

// Portée d'une lecture : toute l'école, ou un programme.
export const VUES_DIRECTION = [
  { valeur: "ecole", libelle: "Toute l'école" },
  { valeur: "programme", libelle: "Un programme" },
] as const;
export type VueDirection = (typeof VUES_DIRECTION)[number]["valeur"];

// Combien de lignes la vue d'ensemble montre avant de renvoyer au détail.
export const LIGNES_VUE_ENSEMBLE = 6;

// Sessions dont les places ont été relevées, la session en cours d'abord : ses inscriptions sont finales.
export const SESSIONS_RELEVEES = ["A2026", "H2027", "E2027"] as const;

export type SectionDirection = (typeof SECTIONS_DIRECTION)[number]["id"];

export const OPTIONS_PERIODE = [
  { valeur: "7", libelle: "7 jours" },
  { valeur: "30", libelle: "30 jours" },
  { valeur: "365", libelle: "12 mois" },
] as const;

export const PERIODE_PAR_DEFAUT = "30";

// D'où vient la nature d'un bloc officiel, dit à la direction qui la relit.
export const LIBELLE_SOURCE_NATURE: Record<string, string> = {
  correction: "corrigée",
  titre: "lue dans le titre",
  calcul: "déduite des crédits, à relire",
  defaut: "supposée à option, à relire",
};
