import { describe, expect, it } from "vitest";
import type { ChoixProgramme } from "@/domain/programmes";
import { chercherProgrammes } from "@/lib/recherche-programme";

const programme = (id: string, titre: string, type: string): ChoixProgramme => ({
  id,
  titre,
  type,
  parcours: [],
});

const PROGRAMMES = [
  programme("cert", "Certificat en finance", "certificat"),
  programme("dess-fin", "D.E.S.S. en finance", "dess"),
  programme("msc-fin", "Maîtrise en finance", "maitrise"),
  programme("msc", "Maîtrise en intelligence d'affaires", "maitrise"),
];

describe("recherche d'un programme", () => {
  it("trouve un titre sans tenir compte des accents ni des points", () => {
    expect(chercherProgrammes(PROGRAMMES, "dess finance", 10).map((p) => p.id)).toEqual([
      "dess-fin",
    ]);
    expect(chercherProgrammes(PROGRAMMES, "maitrise intelligence", 10).map((p) => p.id)).toEqual([
      "msc",
    ]);
  });

  it("montre les maîtrises avant les certificats", () => {
    expect(chercherProgrammes(PROGRAMMES, "finance", 10).map((p) => p.id)).toEqual([
      "msc-fin",
      "dess-fin",
      "cert",
    ]);
  });

  it("s'arrête à la limite demandée", () => {
    expect(chercherProgrammes(PROGRAMMES, "", 2)).toHaveLength(2);
  });
});
