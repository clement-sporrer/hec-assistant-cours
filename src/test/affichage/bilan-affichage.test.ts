import { describe, expect, it } from "vitest";
import type { BlocProgression } from "@/domain/etudiant/recommandation";
import { lignesBilan } from "@/lib/affichage/bilan-affichage";

const bloc = (extra: Partial<BlocProgression>): BlocProgression => ({
  id: "B",
  nom: "Bloc",
  credits_min: 9,
  credits_max: null,
  credits_faits: 0,
  est_obligatoire: true,
  ...extra,
});

describe("bilan en deux lignes", () => {
  it("additionne les obligatoires et les options séparément", () => {
    const lignes = lignesBilan([
      bloc({ id: "O1", credits_min: 15, credits_faits: 6 }),
      bloc({ id: "O2", credits_min: 3, credits_faits: 3 }),
      bloc({ id: "P", credits_min: 15, credits_faits: 3, est_obligatoire: false }),
    ]);
    expect(lignes).toEqual({
      obligatoires: { faits: 9, requis: 18 },
      options: { faits: 3, requis: 15 },
    });
  });

  it("ne compte un bloc dépassé que jusqu'à son minimum", () => {
    const { options } = lignesBilan([
      bloc({ id: "A", credits_min: 3, credits_faits: 9, est_obligatoire: false }),
      bloc({ id: "B", credits_min: 6, credits_faits: 0, est_obligatoire: false }),
    ]);
    expect(options).toEqual({ faits: 3, requis: 9 });
  });

  it("ignore les blocs sans minimum et renvoie null sans bloc compté", () => {
    const lignes = lignesBilan([bloc({ credits_min: 0, est_obligatoire: false })]);
    expect(lignes).toEqual({ obligatoires: null, options: null });
  });
});
