import { describe, expect, it } from "vitest";
import { amortir, indiceApresGlissement, projeter } from "@/lib/glissement";

const LARGEUR = 300;

describe("glisser d'un horaire à l'autre", () => {
  it("passe au suivant quand le doigt part assez loin à gauche", () => {
    expect(indiceApresGlissement(-150, 0, LARGEUR, 0, 3)).toBe(1);
  });

  it("revient au précédent quand le doigt part à droite", () => {
    expect(indiceApresGlissement(150, 0, LARGEUR, 1, 3)).toBe(0);
  });

  it("reste sur le même horaire pour un petit geste lent", () => {
    expect(indiceApresGlissement(-40, 0, LARGEUR, 1, 3)).toBe(1);
  });

  it("change d'horaire sur un petit geste vif : l'élan compte", () => {
    expect(indiceApresGlissement(-20, -600, LARGEUR, 0, 3)).toBe(1);
  });

  it("ne sort jamais des horaires qui existent", () => {
    expect(indiceApresGlissement(-200, -900, LARGEUR, 2, 3)).toBe(2);
    expect(indiceApresGlissement(200, 900, LARGEUR, 0, 3)).toBe(0);
  });
});

describe("élan et résistance", () => {
  it("projette plus loin un geste plus rapide, dans le même sens", () => {
    expect(projeter(800)).toBeGreaterThan(projeter(200));
    expect(projeter(-200)).toBeLessThan(0);
  });

  it("amortit le déplacement au bord sans jamais l'inverser", () => {
    const amorti = amortir(100, LARGEUR);
    expect(amorti).toBeGreaterThan(0);
    expect(amorti).toBeLessThan(100);
    expect(amortir(-100, LARGEUR)).toBeCloseTo(-amorti);
  });
});
