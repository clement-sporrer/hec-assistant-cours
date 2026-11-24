import { describe, expect, it } from "vitest";
import {
  amortir,
  garderRecents,
  indiceApresGlissement,
  projeter,
  vitesseAuLacher,
} from "@/lib/interaction/glissement";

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

describe("vitesse du doigt au lâcher", () => {
  it("mesure la vitesse sur le plus ancien point récent, en pixels par seconde", () => {
    expect(vitesseAuLacher([{ position: 100, t: 0 }], 150, 50)).toBe(1000);
  });

  it("vaut zéro sans point ou sans durée", () => {
    expect(vitesseAuLacher([], 150, 50)).toBe(0);
    expect(vitesseAuLacher([{ position: 100, t: 50 }], 150, 50)).toBe(0);
  });

  it("oublie les points plus vieux que la fenêtre de mesure", () => {
    const trace = garderRecents([{ position: 0, t: 0 }], { position: 80, t: 250 });
    expect(trace).toEqual([{ position: 80, t: 250 }]);
  });
});
