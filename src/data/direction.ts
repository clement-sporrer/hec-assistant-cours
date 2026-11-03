// Sections de l'espace direction et libellés du tableau de bord.
export const SECTIONS_DIRECTION = [
  { id: "regles", libelle: "Règles du programme" },
  { id: "tableau", libelle: "Tableau de bord" },
  { id: "rapport", libelle: "Rapport de session" },
  { id: "horaires", libelle: "Horaires" },
] as const;

export type SectionDirection = (typeof SECTIONS_DIRECTION)[number]["id"];

export const OPTIONS_PERIODE = [
  { valeur: "7", libelle: "7 jours" },
  { valeur: "30", libelle: "30 jours" },
  { valeur: "365", libelle: "12 mois" },
] as const;

export const PERIODE_PAR_DEFAUT = "30";
