import { describe, expect, it } from "vitest";
import { etatBloc } from "@/domain/etudiant/etat-bloc";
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

describe("état d'un bloc", () => {
  it("complète un bloc avec les crédits prévus par l'horaire", () => {
    const etat = etatBloc(bloc({ credits_faits: 6 }), 3);
    expect(etat).toMatchObject({ total: 9, restant: 0, est_complete: true });
  });

  it("plafonne les crédits utiles au minimum d'un bloc dépassé", () => {
    const etat = etatBloc(bloc({ credits_min: 3, credits_max: 6, credits_faits: 9 }));
    expect(etat).toMatchObject({
      total: 9,
      credits_utiles: 3,
      est_complete: true,
      depasse_max: true,
    });
  });

  it("ne complète jamais un bloc sans minimum", () => {
    const etat = etatBloc(bloc({ credits_min: 0, credits_faits: 6 }));
    expect(etat).toMatchObject({ est_facultatif: true, est_complete: false, restant: 0 });
  });

  it("donne au bilan les mêmes crédits que la progression bloc par bloc", () => {
    const blocs = [
      bloc({ id: "O1", credits_min: 6, credits_faits: 12 }),
      bloc({ id: "O2", credits_min: 9, credits_faits: 3 }),
    ];
    const parBloc = blocs.reduce((s, b) => s + etatBloc(b).credits_utiles, 0);
    expect(lignesBilan(blocs).obligatoires?.faits).toBe(parBloc);
  });
});
