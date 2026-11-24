import { describe, expect, it } from "vitest";
import type { Preferences } from "@/domain/etudiant/preferences";
import type { Reponse } from "@/domain/etudiant/recommandation";
import { AUTRES_COURS_MAX } from "@/server/moteur/autres-cours";
import { groupesSeChevauchent } from "@/server/moteur/horaires";
import { recommander } from "@/server/moteur/recommander";
import { catalogueTest, requeteTest } from "@/test/moteur/fixture";

const executer = (preferences: Partial<Preferences> = {}) =>
  recommander(catalogueTest(), [], requeteTest(preferences));

function disponibles(reponse: Reponse) {
  if (reponse.statut !== "scenarios_disponibles")
    throw new Error(`Statut inattendu : ${reponse.statut}`);
  return reponse;
}

describe("autres cours possibles", () => {
  const reponse = disponibles(executer());
  const proposes = new Set(reponse.scenarios.flatMap((s) => s.cours.map((c) => c.id)));

  it("trouve d'autres cours quand le catalogue en offre plus que les horaires proposés", () => {
    expect(reponse.autres_cours.length).toBeGreaterThan(0);
  });

  it("ne répète aucun cours déjà dans un horaire proposé", () => {
    expect(reponse.autres_cours.filter((c) => proposes.has(c.id))).toEqual([]);
  });

  it("ne liste chaque cours qu'une fois, sans dépasser la limite", () => {
    const ids = reponse.autres_cours.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeLessThanOrEqual(AUTRES_COURS_MAX);
  });

  it("tient sa promesse : chaque autre cours, une fois gardé, entre dans un horaire sans conflit", () => {
    for (const autre of reponse.autres_cours) {
      const avec = disponibles(executer({ cours_imposes: [autre.id] }));
      for (const scenario of avec.scenarios) {
        expect(scenario.cours.map((c) => c.id)).toContain(autre.id);
        const seances = scenario.cours.map((c) => c.seances);
        seances.forEach((a, i) =>
          seances.slice(i + 1).forEach((b) => expect(groupesSeChevauchent(a, b)).toBe(false)),
        );
      }
    }
  });

  it("ne propose jamais un cours écarté par l'étudiant", () => {
    const premier = reponse.autres_cours[0];
    if (!premier) return;
    const sans = disponibles(executer({ cours_exclus: [premier.id] }));
    expect(sans.autres_cours.map((c) => c.id)).not.toContain(premier.id);
  });
});
