import { describe, expect, it } from "vitest";
import { formaterDuree } from "@/lib/texte/duree-affichage";

describe("mise en forme d'une durée", () => {
  it("affiche les minutes et les secondes à deux chiffres", () => {
    expect(formaterDuree(260)).toBe("4 min 20 s");
  });

  it("n'affiche que les secondes sous la minute", () => {
    expect(formaterDuree(45)).toBe("45 s");
  });

  it("complète les secondes à deux chiffres après la minute", () => {
    expect(formaterDuree(65)).toBe("1 min 05 s");
  });

  it("arrondit une durée fractionnaire", () => {
    expect(formaterDuree(90.4)).toBe("1 min 30 s");
  });
});
