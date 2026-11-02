import { describe, expect, it } from "vitest";
import type { CoursPropose, Scenario } from "@/domain/recommandation";
import { differenceAvecPremier, plageHoraire } from "@/lib/scenario-affichage";

const cours = (code: string): CoursPropose => ({
  id: `C_${code}`,
  code,
  titre: code,
  credits: 3,
  categorie: "option_specialisation",
  domaine: null,
  langue: "fr",
  groupe: "J01",
  seances: [],
  raisons: [],
  remarques: [],
});

const scenario = (...codes: string[]): Scenario => ({
  rang: 1,
  score: 0,
  cours: codes.map(cours),
  credits_total: null,
  credits_par_bloc: {},
});

describe("ce qui distingue un scénario du premier", () => {
  const scenarios = [
    scenario("60600", "60701"),
    scenario("60600", "60110"),
    scenario("60701", "60600"),
  ];

  it("ne décrit rien pour le premier", () => {
    expect(differenceAvecPremier(scenarios, 0)).toBeNull();
  });

  it("nomme les cours qui changent", () => {
    expect(differenceAvecPremier(scenarios, 1)).toBe("avec 60110");
  });

  it("dit quand seuls les groupes changent", () => {
    expect(differenceAvecPremier(scenarios, 2)).toBe("mêmes cours, autres groupes");
  });
});

describe("plage d'heures du calendrier", () => {
  it("se limite aux heures des séances, arrondies aux repères pairs", () => {
    expect(
      plageHoraire([
        { debut: "12:00", fin: "15:00" },
        { debut: "08:30", fin: "11:30" },
      ]),
    ).toEqual({ debut: 8, fin: 16 });
  });

  it("montre la journée entière sans séance", () => {
    expect(plageHoraire([])).toEqual({ debut: 8, fin: 22 });
  });

  it("ne dépasse jamais 22 h", () => {
    expect(plageHoraire([{ debut: "18:45", fin: "21:45" }])).toEqual({ debut: 18, fin: 22 });
  });
});
