import { describe, expect, it } from "vitest";
import { THEMES, type Theme } from "@/data/marque/themes";
import { themeDeLaRecherche, variablesDuTheme } from "@/lib/affichage/theme";

const luminance = (hex: string) => {
  const [r, v, b] = [1, 3, 5]
    .map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * v! + 0.0722 * b!;
};
const contraste = (a: string, b: string) => {
  const [clair, sombre] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (clair! + 0.05) / (sombre! + 0.05);
};
const CONTRASTE_TEXTE_MIN = 4.5;

describe("thème d'une école", () => {
  it("lit le thème dans l'adresse et ignore une valeur inconnue", () => {
    expect(themeDeLaRecherche({ theme: "bordeaux" })).toBe("bordeaux");
    expect(themeDeLaRecherche({ theme: "rose" })).toBe("marine");
    expect(themeDeLaRecherche({ theme: "constructor" })).toBe("marine");
    expect(themeDeLaRecherche({})).toBe("marine");
  });

  it("ne pose aucun jeton pour le thème par défaut, quatre pour un autre", () => {
    expect(variablesDuTheme("marine")).toBeUndefined();
    expect(variablesDuTheme("vert")).toEqual({
      "--primary": "#0f4a3a",
      "--primary-hover": "#15604b",
      "--accent": "#1a7a5e",
      "--accent-soft": "#e6f4ef",
    });
  });

  it.each(Object.entries<Theme>(THEMES))("garde un texte lisible en %s", (_id, theme) => {
    expect(contraste("#ffffff", theme.primary)).toBeGreaterThanOrEqual(CONTRASTE_TEXTE_MIN);
    expect(contraste("#ffffff", theme.primary_hover)).toBeGreaterThanOrEqual(CONTRASTE_TEXTE_MIN);
    expect(contraste(theme.accent, "#ffffff")).toBeGreaterThanOrEqual(CONTRASTE_TEXTE_MIN);
    expect(contraste(theme.accent, theme.accent_soft)).toBeGreaterThanOrEqual(CONTRASTE_TEXTE_MIN);
  });
});
