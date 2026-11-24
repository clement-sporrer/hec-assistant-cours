import { describe, expect, it } from "vitest";
import { indexApresTouche, tabIndexItinerant } from "@/lib/interaction/navigation-fleches";

describe("navigation aux flèches dans un groupe de choix", () => {
  it("avance, recule et boucle aux extrémités", () => {
    expect(indexApresTouche("ArrowRight", 0, 3)).toBe(1);
    expect(indexApresTouche("ArrowDown", 2, 3)).toBe(0);
    expect(indexApresTouche("ArrowLeft", 0, 3)).toBe(2);
    expect(indexApresTouche("ArrowUp", 1, 3)).toBe(0);
  });

  it("va au début ou à la fin, ignore les autres touches", () => {
    expect(indexApresTouche("Home", 2, 3)).toBe(0);
    expect(indexApresTouche("End", 0, 3)).toBe(2);
    expect(indexApresTouche("Enter", 1, 3)).toBeNull();
    expect(indexApresTouche("ArrowRight", 0, 0)).toBeNull();
  });

  it("laisse un seul arrêt Tab : l'option choisie, sinon la première", () => {
    expect([0, 1, 2].map((i) => tabIndexItinerant(i, 1))).toEqual([-1, 0, -1]);
    expect([0, 1, 2].map((i) => tabIndexItinerant(i, -1))).toEqual([0, -1, -1]);
  });
});
