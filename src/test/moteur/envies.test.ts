import { describe, expect, it } from "vitest";
import type { Preferences } from "@/domain/preferences";
import { preferencesSchema } from "@/domain/preferences";
import type { Reponse, Requete } from "@/domain/recommandation";
import { recommander } from "@/server/moteur/recommander";
import { catalogueTest, profilTest, requeteTest } from "@/test/moteur/fixture";

const executer = (preferences: Partial<Preferences> = {}, extra: Partial<Requete> = {}) =>
  recommander(catalogueTest(), [], requeteTest(preferences, extra));

function scenarios(reponse: Reponse) {
  if (reponse.statut !== "scenarios_disponibles")
    throw new Error(`Statut inattendu : ${reponse.statut}`);
  return reponse.scenarios;
}

describe("recommander : thèmes d'intérêt", () => {
  it("favorise un cours portant le thème choisi et nomme le thème", () => {
    const reponse = executer({
      interets: { domaines: [], etiquettes: ["visualisation"], imperatif: false },
    });
    const cours = scenarios(reponse)
      .flatMap((s) => s.cours)
      .find((c) => c.id === "C_60701");
    expect(cours?.raisons).toContain(
      "Correspond à votre intérêt : Tableaux de bord et visualisation",
    );
  });

  it("impose un cours du thème obligatoire dans chaque scénario", () => {
    const reponse = executer({
      nombre_cours: { valeur: 2, imperatif: true },
      interets: { domaines: [], etiquettes: ["visualisation"], imperatif: true },
    });
    for (const scenario of scenarios(reponse))
      expect(scenario.cours.map((c) => c.id)).toContain("C_60701");
  });
});

describe("recommander : cours à suivre absolument", () => {
  it("place le cours demandé dans chaque scénario, même peu prioritaire", () => {
    const reponse = executer({
      nombre_cours: { valeur: 2, imperatif: true },
      cours_imposes: ["C_20004"],
    });
    for (const scenario of scenarios(reponse))
      expect(scenario.cours.map((c) => c.id)).toContain("C_20004");
  });

  it("explique le choix par la demande de l'étudiant", () => {
    const reponse = executer({ cours_imposes: ["C_20004"] });
    const cours = scenarios(reponse)[0]!.cours.find((c) => c.id === "C_20004");
    expect(cours?.raisons).toContain("Vous avez demandé ce cours");
  });

  it("accepte la variante linguistique d'un cours demandé", () => {
    const reponse = executer({ cours_imposes: ["C_10002"], langues: ["en"] });
    for (const scenario of scenarios(reponse))
      expect(scenario.cours.map((c) => c.id)).toContain("C_10002A");
  });

  it("explique pourquoi un cours déjà fait ne peut pas être imposé et propose de le retirer", () => {
    const reponse = executer(
      { cours_imposes: ["C_20004"] },
      { profil: profilTest({ cours_reussis: ["C_20004"] }) },
    );
    expect(reponse.statut).toBe("aucune_solution");
    if (reponse.statut !== "aucune_solution") return;
    expect(reponse.blocages.flatMap((b) => b.details).join(" ")).toContain(
      "20004 Cours C_20004 est déjà fait",
    );
    expect(reponse.ajustements.map((a) => a.libelle)).toContain("Ne plus imposer de cours");
  });

  it("refuse plus de cours imposés que de cours demandés", () => {
    const preferences = {
      ...requeteTest().preferences,
      nombre_cours: { valeur: 1, imperatif: false },
      cours_imposes: ["C_10001", "C_20001"],
    };
    expect(preferencesSchema.safeParse(preferences).success).toBe(false);
  });
});
