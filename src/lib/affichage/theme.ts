import { PARAMETRE_THEME, THEME_PAR_DEFAUT, THEMES, type IdTheme } from "@/data/marque/themes";

const estIdTheme = (valeur: unknown): valeur is IdTheme =>
  typeof valeur === "string" && Object.hasOwn(THEMES, valeur);

// Le thème demandé dans l'adresse ; toute valeur inconnue rend le thème par défaut.
export function themeDeLaRecherche(recherche: Record<string, unknown>): IdTheme {
  const demande = recherche[PARAMETRE_THEME];
  return estIdTheme(demande) ? demande : THEME_PAR_DEFAUT;
}

// Les jetons à poser sur <html> pour ce thème. Rien pour le thème par défaut : styles.css suffit.
export function variablesDuTheme(id: IdTheme): Record<string, string> | undefined {
  if (id === THEME_PAR_DEFAUT) return undefined;
  const theme = THEMES[id];
  return {
    "--primary": theme.primary,
    "--primary-hover": theme.primary_hover,
    "--accent": theme.accent,
    "--accent-soft": theme.accent_soft,
  };
}
