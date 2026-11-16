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

  it("trouve un titre à apostrophe courbe quand on tape l'apostrophe droite, et l'inverse", () => {
    const courbe = [
      programme("msc-ia", "Maîtrise \u2013 intelligence d\u2019affaires", "maitrise"),
    ];
    expect(chercherProgrammes(courbe, "intelligence d'affaires", 10)).toHaveLength(1);
    expect(chercherProgrammes(PROGRAMMES, "intelligence d\u2019affaires", 10)).toHaveLength(1);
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
