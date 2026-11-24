import { describe, expect, it } from "vitest";
import type { CoursPropose, Scenario } from "@/domain/etudiant/recommandation";
import {
  differenceAvecPremier,
  plageCadree,
  plageHoraire,
} from "@/lib/affichage/scenario-affichage";

const cours = (code: string): CoursPropose => ({
  id: `C_${code}`,
  code,
  titre: code,
  credits: 3,
  categorie: "option_specialisation",
  langue: "fr",
  groupe: "J01",
  groupe_id: `H2027_${code}_J01`,
  lieu: null,
  seances: [],
  groupes: [],
  raisons: [],
  remarques: [],
  alerte_report: null,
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
  it("montre toujours la journée de 8 h à 22 h, même quand les cours commencent à midi", () => {
    expect(plageHoraire([{ debut: "12:00", fin: "15:00" }])).toEqual({ debut: 8, fin: 22 });
  });

  it("montre la journée entière sans séance", () => {
    expect(plageHoraire([])).toEqual({ debut: 8, fin: 22 });
  });

  it("s'élargit pour une séance hors de la journée, arrondie aux repères pairs", () => {
    expect(plageHoraire([{ debut: "07:00", fin: "22:30" }])).toEqual({ debut: 6, fin: 24 });
  });
});

describe("plage du calendrier à l'écran, cadrée sur les cours", () => {
  it("commence et finit aux repères pairs qui entourent les cours", () => {
    expect(
      plageCadree([
        { debut: "08:30", fin: "11:30" },
        { debut: "15:30", fin: "18:30" },
      ]),
    ).toEqual({ debut: 8, fin: 20 });
  });

  it("garde au moins six heures autour d'un seul cours", () => {
    expect(plageCadree([{ debut: "12:00", fin: "15:00" }])).toEqual({ debut: 12, fin: 18 });
  });

  it("élargit vers le matin quand le cours finit le soir", () => {
    expect(plageCadree([{ debut: "18:45", fin: "21:45" }])).toEqual({ debut: 16, fin: 22 });
  });

  it("montre la journée de cours sans séance", () => {
    expect(plageCadree([])).toEqual({ debut: 8, fin: 22 });
  });
});
