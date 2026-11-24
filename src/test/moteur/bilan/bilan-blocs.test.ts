import { describe, expect, it } from "vitest";
import type { Reponse } from "@/domain/etudiant/recommandation";
import { construireBilanBlocs } from "@/server/moteur/bilan/bilan-blocs";
import { recommander } from "@/server/moteur/recommander";
import { catalogueTest, profilTest, requeteTest } from "@/test/moteur/fixture";

function scenariosDe(reponse: Reponse) {
  if (reponse.statut !== "scenarios_disponibles") throw new Error(`Statut : ${reponse.statut}`);
  return reponse;
}

describe("bilan des blocs de crédits", () => {
  it("ne suit que les blocs du cheminement de l'étudiant", () => {
    const projet = construireBilanBlocs(catalogueTest(), profilTest({ cheminement: "PROJECT" }));
    expect(projet.blocs.map((b) => b.id)).toEqual(["B_REQ", "B_OPT_P"]);
  });

  it("compte les crédits des cours réussis dans leur bloc", () => {
    const profil = profilTest({ cours_reussis: ["C_10001", "C_20001"] });
    const { blocs } = construireBilanBlocs(catalogueTest(), profil);
    expect(Object.fromEntries(blocs.map((b) => [b.id, b.credits_faits]))).toEqual({
      B_REQ: 3,
      B_OPT_P: 3,
    });
  });

  it("distingue les blocs obligatoires des blocs à option", () => {
    const { blocs } = construireBilanBlocs(catalogueTest(), profilTest({ cheminement: "PROJECT" }));
    expect(Object.fromEntries(blocs.map((b) => [b.id, b.est_obligatoire]))).toEqual({
      B_REQ: true,
      B_OPT_P: false,
    });
  });

  it("donne pour chaque scénario les crédits qu'il ajoute à chaque bloc", () => {
    const reponse = scenariosDe(recommander(catalogueTest(), [], requeteTest()));
    for (const scenario of reponse.scenarios) {
      const total = Object.values(scenario.credits_par_bloc).reduce((s, c) => s + c, 0);
      expect(total).toBe(scenario.cours.length * 3);
    }
  });

  it("signale que les crédits sont supposés quand la BD ne les donne pas", () => {
    const reponse = scenariosDe(recommander(catalogueTest(), [], requeteTest()));
    expect(reponse.contexte.est_credits_presumes).toBe(true);
  });
});
