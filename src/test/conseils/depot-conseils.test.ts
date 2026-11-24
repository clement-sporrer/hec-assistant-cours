import { describe, expect, it } from "vitest";
import { conseilsSaisieSchema, type Conseils } from "@/domain/direction/conseils";
import { depotConseilsEnMemoire } from "@/server/conseils/depot-conseils.server";

const conseils = (programme: string, texte: string): Conseils => ({
  programme,
  titre: "Hiver 2027",
  texte,
  mis_a_jour_le: "2026-11-03T12:00:00.000Z",
});

describe("dépôt des recommandations", () => {
  it("garde un texte par programme", async () => {
    const depot = depotConseilsEnMemoire();
    await depot.enregistrer(conseils("intelligence-affaires", "Texte IA"));
    await depot.enregistrer(conseils("finance", "Texte finance"));
    expect((await depot.lire("intelligence-affaires"))?.texte).toBe("Texte IA");
    expect((await depot.lire("finance"))?.texte).toBe("Texte finance");
  });

  it("remplace le texte précédent du même programme", async () => {
    const depot = depotConseilsEnMemoire();
    await depot.enregistrer(conseils("intelligence-affaires", "Ancien"));
    await depot.enregistrer(conseils("intelligence-affaires", "Nouveau"));
    expect((await depot.lire("intelligence-affaires"))?.texte).toBe("Nouveau");
  });

  it("rend null sans texte, ou après un retrait", async () => {
    const depot = depotConseilsEnMemoire();
    expect(await depot.lire("finance")).toBeNull();
    await depot.enregistrer(conseils("finance", "Texte"));
    await depot.retirer("finance");
    expect(await depot.lire("finance")).toBeNull();
  });
});

describe("saisie des recommandations", () => {
  it("refuse un texte vide et un titre vide", () => {
    expect(
      conseilsSaisieSchema.safeParse({ programme: "msc", titre: "T", texte: "  " }).success,
    ).toBe(false);
    expect(
      conseilsSaisieSchema.safeParse({ programme: "msc", titre: " ", texte: "x" }).success,
    ).toBe(false);
  });

  it("refuse un texte trop long", () => {
    const saisie = { programme: "msc", titre: "T", texte: "x".repeat(6001) };
    expect(conseilsSaisieSchema.safeParse(saisie).success).toBe(false);
  });
});
