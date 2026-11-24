// Marque blanche : la couleur d'une école tient dans quatre jetons de src/styles.css. Le reste (police,
// formes, ambre du cours offert une seule saison) ne change pas d'une école à l'autre.
export interface Theme {
  libelle: string;
  // Boutons, titres, onglet actif. Blanc dessus : 4,5:1 au moins.
  primary: string;
  primary_hover: string;
  // Liens, jauges, choix retenu, focus. Sur blanc : 4,5:1 au moins.
  accent: string;
  accent_soft: string;
}

export const THEMES = {
  marine: {
    libelle: "Marine",
    primary: "#0b2b5c",
    primary_hover: "#14407f",
    accent: "#1466c0",
    accent_soft: "#e8f1fb",
  },
  bordeaux: {
    libelle: "Bordeaux",
    primary: "#6b1228",
    primary_hover: "#851a35",
    accent: "#a3243f",
    accent_soft: "#fbeaee",
  },
  vert: {
    libelle: "Vert",
    primary: "#0f4a3a",
    primary_hover: "#15604b",
    accent: "#1a7a5e",
    accent_soft: "#e6f4ef",
  },
} as const satisfies Record<string, Theme>;

export type IdTheme = keyof typeof THEMES;

// Le thème servi sans réglage : celui de styles.css.
export const THEME_PAR_DEFAUT: IdTheme = "marine";
// Paramètre d'adresse qui habille le site aux couleurs d'une école, pour une démonstration : ?theme=bordeaux
export const PARAMETRE_THEME = "theme";
