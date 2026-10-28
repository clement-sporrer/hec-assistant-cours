import { describe, expect, it } from "vitest";
import { analyserAdmissibilite } from "@/server/moteur/admissibilite";
import { catalogueTest, profilTest } from "@/test/moteur/fixture";

const ids = (cheminement: "THESIS" | "PROJECT", coursReussis: string[] = []) =>
  analyserAdmissibilite(
    catalogueTest(),
    profilTest({ cheminement, cours_reussis: coursReussis }),
  ).admissibles.map((c) => c.id);

describe("analyserAdmissibilite", () => {
  it("exclut un cours réussi et sa variante linguistique", () => {
    const admissibles = ids("PROJECT", ["C_10002A"]);
    expect(admissibles).not.toContain("C_10002");
    expect(admissibles).not.toContain("C_10002A");
  });

  it("exclut les activités de recherche et les cours retirés pour les cohortes récentes", () => {
    const admissibles = ids("THESIS");
    expect(admissibles).not.toContain("C_40001");
    expect(admissibles).not.toContain("C_20003");
  });

  it("réserve les cours avancés au cheminement mémoire", () => {
    expect(ids("THESIS")).toContain("C_30001");
    expect(ids("PROJECT")).not.toContain("C_30001");
  });

  it("ferme le bloc d'options mémoire une fois ses 3 crédits acquis", () => {
    const resultat = analyserAdmissibilite(
      catalogueTest(),
      profilTest({ cheminement: "THESIS", cours_reussis: ["C_20001"] }),
    );
    expect(resultat.admissibles.map((c) => c.id)).not.toContain("C_20002");
    expect(resultat.estHypotheseCreditsUtilisee).toBe(true);
  });

  it("n'ouvre le cours de préparation que s'il est exigé à l'admission", () => {
    expect(ids("PROJECT")).not.toContain("C_20712");
    const exige = analyserAdmissibilite(
      catalogueTest(),
      profilTest({ est_preparation_exigee: true }),
    );
    expect(exige.admissibles.map((c) => c.id)).toContain("C_20712");
  });
});
