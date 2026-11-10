// Sections de l'espace direction, de ce qui se lit à ce qui se règle : ce qui s'est passé (inscriptions réelles),
// ce qui s'annonce (demande, rapport à transmettre), puis ce que la direction dit et impose aux étudiants.
// L'offre de cours est lue directement : aucun horaire n'est à déposer.
export const SECTIONS_DIRECTION = [
  { id: "inscriptions", libelle: "Inscriptions réelles" },
  { id: "tableau", libelle: "Demande des étudiants" },
  { id: "rapport", libelle: "Rapport de session" },
  { id: "conseils", libelle: "Recommandations aux étudiants" },
  { id: "regles", libelle: "Règles du programme" },
] as const;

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
