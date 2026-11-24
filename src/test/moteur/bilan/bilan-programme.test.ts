import { describe, expect, it } from "vitest";
import { construireBilanProgramme } from "@/server/moteur/bilan/bilan-programme";
import { catalogueTest, profilTest, regleTest } from "@/test/moteur/fixture";

describe("bilan du programme (où j'en suis)", () => {
  it("liste les obligatoires qui restent, une fois chacun et sans ceux déjà faits", () => {
    const bilan = construireBilanProgramme(
      catalogueTest(),
      [],
      profilTest({ cours_reussis: ["C_10001"] }),
    );
    expect(bilan.obligatoires_restants.map((c) => c.code).sort()).toEqual(["10002", "60701"]);
  });

  it("nomme les cours déjà faits, par numéro, sans inventer celui que le catalogue ne connaît pas", () => {
    const bilan = construireBilanProgramme(
      catalogueTest(),
      [],
      profilTest({ cours_reussis: ["C_10002A", "C_INCONNU", "C_10001"] }),
    );
    expect(bilan.cours_faits.map((c) => c.code)).toEqual(["10001", "10002A"]);
    expect(bilan.cours_faits.every((c) => c.est_au_programme)).toBe(true);
  });

  it("ne liste aucun cours fait pour un dossier vide", () => {
    const bilan = construireBilanProgramme(catalogueTest(), [], profilTest({ cours_reussis: [] }));
    expect(bilan.cours_faits).toEqual([]);
  });

  it("compte un cours fait dans sa version anglaise", () => {
    const bilan = construireBilanProgramme(
      catalogueTest(),
      [],
      profilTest({ cours_reussis: ["C_10002A"] }),
    );
    expect(bilan.obligatoires_restants.map((c) => c.code)).not.toContain("10002");
  });

  it("dit si les exigences sont celles de l'année d'admission", () => {
    const bilanDe = (annee_admission: number | null) =>
      construireBilanProgramme(catalogueTest(), [], profilTest({ annee_admission }));
    expect(bilanDe(2025).est_version_admission).toBe(true);
    expect(bilanDe(2024).est_version_admission).toBe(false);
    expect(bilanDe(null).est_version_admission).toBe(false);
  });

  it("signale les cours donnés une seule saison", () => {
    const bilan = construireBilanProgramme(catalogueTest(), [], profilTest());
    expect(bilan.rares).toEqual([
      {
        code: "20004",
        titre: "Cours C_20004",
        credits: null,
        saison: "hiver",
        est_obligatoire: false,
      },
    ]);
  });

  it("classe en tête les cours dont dépendent d'autres cours", () => {
    const regle = regleTest({ cours: "60701", requis: "10001" });
    const bilan = construireBilanProgramme(catalogueTest(), [regle], profilTest());
    expect(bilan.debloquants.map((c) => [c.code, c.debloque.map((d) => d.code)])).toEqual([
      ["10001", ["60701"]],
    ]);
  });

  it("ne compte pas une règle « l'un de ces cours » déjà remplie par un autre cours fait", () => {
    const regle = regleTest({ cours: "60701", requis: "10002", alternatives: ["10001"] });
    const fait = profilTest({ cours_reussis: ["C_10001"] });
    expect(construireBilanProgramme(catalogueTest(), [regle], fait).debloquants).toEqual([]);
  });

  it("ignore une règle désactivée ou un cours déjà fait", () => {
    const inactive = regleTest({ cours: "60701", requis: "10001", est_active: false });
    expect(construireBilanProgramme(catalogueTest(), [inactive], profilTest()).debloquants).toEqual(
      [],
    );
    const active = regleTest({ cours: "60701", requis: "10001" });
    const fait = profilTest({ cours_reussis: ["C_60701"] });
    expect(construireBilanProgramme(catalogueTest(), [active], fait).debloquants).toEqual([]);
  });

  it("donne les crédits du programme : 45 à la M. Sc.", () => {
    const bilan = construireBilanProgramme(
      catalogueTest(),
      [],
      profilTest({ cours_reussis: ["C_10001"] }),
    );
    // 9 crédits d'obligatoires exigés dans le catalogue de test, 3 faits : il en manque 6.
    expect(bilan.credits).toEqual({
      total: 45,
      faits: 3,
      reserves: 0,
      restants: 42,
      manque_obligatoires: 6,
    });
    expect(bilan.est_credits_presumes).toBe(true);
  });
});
