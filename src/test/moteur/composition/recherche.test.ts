import { describe, expect, it } from "vitest";
import type { Cours } from "@/domain/catalogue";
import {
  enumererCombinaisons,
  estCombinaisonPermise,
  type Option,
} from "@/server/moteur/composition/recherche";

const option = (cle: string, jour: number, categorie = "option_specialisation"): Option => ({
  cours: { id: cle, code: cle, categorie, credits: 3 } as Cours,
  cle,
  groupe: "1",
  groupe_id: `g_${cle}`,
  est_groupe_provisoire: false,
  seances: [{ jour_iso: jour, debut: "08:30", fin: "11:30" }],
  evaluation: { score: 10, raisons: [], remarques: [], alerte_report: null },
});

const SANS_LIMITE = { plafonds: new Map<string, number>(), creditsProgramme: null };
const OPTIONS = [option("A", 1), option("B", 2), option("C", 3), option("D", 4)];

describe("enumererCombinaisons", () => {
  it("énumère toutes les combinaisons sans limite", () => {
    expect(enumererCombinaisons(OPTIONS, 2, SANS_LIMITE)).toHaveLength(6);
  });

  it("s'arrête à la première combinaison quand la limite vaut 1", () => {
    expect(enumererCombinaisons(OPTIONS, 2, SANS_LIMITE, undefined, undefined, 1)).toHaveLength(1);
  });

  it("respecte le plafond d'un bloc d'une branche à l'autre", () => {
    const limites = { ...SANS_LIMITE, plafonds: new Map([["option_specialisation", 1]]) };
    const avecObligatoire = [...OPTIONS, option("E", 5, "obligatoire_programme")];
    const trouvees = enumererCombinaisons(avecObligatoire, 2, limites);
    expect(trouvees).toHaveLength(4);
    for (const c of trouvees) expect(c.options.map((o) => o.cle)).toContain("E");
  });

  it("garde les crédits du programme à jour quand une branche est abandonnée", () => {
    const limites = {
      ...SANS_LIMITE,
      creditsProgramme: { total: 45, faits: 39, reserves: 0, restants: 6, manque_obligatoires: 0 },
    };
    expect(enumererCombinaisons(OPTIONS, 2, limites)).toHaveLength(6);
    expect(enumererCombinaisons(OPTIONS, 3, limites)).toHaveLength(0);
  });
});

describe("estCombinaisonPermise", () => {
  it("refuse deux groupes qui se chevauchent", () => {
    expect(estCombinaisonPermise([option("A", 1), option("B", 1)], SANS_LIMITE)).toBe(false);
  });

  it("refuse deux fois le même cours", () => {
    expect(estCombinaisonPermise([option("A", 1), option("A", 2)], SANS_LIMITE)).toBe(false);
  });
});
