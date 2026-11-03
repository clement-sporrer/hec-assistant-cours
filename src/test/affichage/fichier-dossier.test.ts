import { describe, expect, it } from "vitest";
import { brouillonInitial } from "@/components/assistant/etapes/brouillon";
import { depuisContenuFichier, versContenuFichier } from "@/lib/fichier-dossier";

describe("dossier exporté dans un fichier", () => {
  it("se réimporte à l'identique", () => {
    const dossier = { ...brouillonInitial(), annee_admission: 2025, cours_reussis: ["C_60600"] };
    expect(depuisContenuFichier(versContenuFichier(dossier))).toEqual(dossier);
  });

  it("refuse un fichier d'une autre forme", () => {
    expect(depuisContenuFichier('{"version":1,"dossier":{"programme":42}}')).toBeNull();
    expect(depuisContenuFichier("pas du json")).toBeNull();
    expect(depuisContenuFichier('{"version":2,"dossier":{}}')).toBeNull();
  });
});
