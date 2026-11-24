import { describe, expect, it } from "vitest";
import type { Plage, Preferences } from "@/domain/etudiant/preferences";
import type { Reponse, Scenario } from "@/domain/etudiant/recommandation";
import { ajusterHoraire } from "@/server/moteur/ajuster";
import { recommander } from "@/server/moteur/recommander";
import { catalogueTest, requeteTest } from "@/test/moteur/fixture";

// C_10002 a deux groupes (lundi et mardi 8 h 30) ; C_10001 n'a que le lundi 8 h 30.
const LUNDI_10001 = "H2026_C_10001_1";
const LUNDI_10002 = "H2026_C_10002_1";
const MARDI_10002 = "H2026_C_10002_2";
const VENDREDI_20002 = "H2026_C_20002_1";
const MARDI_MATIN: Plage = { jour_iso: 2, debut: "08:00", fin: "12:00", niveau: "indisponible" };

const deuxCours = (imposes: string[], extra: Partial<Preferences> = {}) =>
  requeteTest({ cours_imposes: imposes, nombre_cours: { valeur: 2, imperatif: true }, ...extra });

function premierHoraire(reponse: Reponse): Scenario {
  if (reponse.statut !== "scenarios_disponibles") throw new Error(`Statut : ${reponse.statut}`);
  return reponse.scenarios[0]!;
}

const groupesDe = (scenario: Scenario, coursId: string) =>
  scenario.cours.find((c) => c.id === coursId)!.groupes;

describe("groupes d'un cours de l'horaire", () => {
  it("liste tous les groupes du cours, le choisi en premier", () => {
    const horaire = premierHoraire(
      recommander(catalogueTest(), [], deuxCours(["C_10002", "C_20002"])),
    );
    const groupes = groupesDe(horaire, "C_10002");
    expect(groupes.map((g) => g.etat)).toEqual(["choisi", "possible"]);
  });

  it("nomme le cours de l'horaire qu'un autre groupe chevaucherait", () => {
    const horaire = premierHoraire(
      recommander(catalogueTest(), [], deuxCours(["C_10001", "C_10002"])),
    );
    const lundi = groupesDe(horaire, "C_10002").find((g) => g.id === LUNDI_10002);
    expect([lundi?.etat, lundi?.conflits]).toEqual(["chevauche", ["10001"]]);
  });

  it("marque indisponible un groupe sur une indisponibilité de l'étudiant", () => {
    const requete = deuxCours(["C_10002", "C_20002"], { plages_interdites: [MARDI_MATIN] });
    const mardi = groupesDe(
      premierHoraire(recommander(catalogueTest(), [], requete)),
      "C_10002",
    ).find((g) => g.id === MARDI_10002);
    expect(mardi?.etat).toBe("indisponible");
  });
});

describe("horaire ajusté à la main", () => {
  it("accepte un autre groupe possible et le place dans l'horaire", () => {
    const requete = deuxCours(["C_10002", "C_20002"]);
    const resultat = ajusterHoraire(catalogueTest(), [], {
      requete,
      rang: 1,
      groupes: [MARDI_10002, VENDREDI_20002],
    });
    if (resultat.statut !== "ajuste") throw new Error(resultat.message);
    const cours = resultat.scenario.cours.find((c) => c.id === "C_10002");
    expect([cours?.groupe_id, cours?.seances[0]?.jour_iso]).toEqual([MARDI_10002, 2]);
  });

  it("refuse deux groupes qui se chevauchent", () => {
    const resultat = ajusterHoraire(catalogueTest(), [], {
      requete: deuxCours(["C_10001", "C_10002"]),
      rang: 1,
      groupes: [LUNDI_10001, LUNDI_10002],
    });
    expect(resultat.statut).toBe("refuse");
  });

  it("refuse un groupe sur une indisponibilité, sans l'assouplir", () => {
    const resultat = ajusterHoraire(catalogueTest(), [], {
      requete: deuxCours(["C_10002", "C_20002"], { plages_interdites: [MARDI_MATIN] }),
      rang: 1,
      groupes: [MARDI_10002, VENDREDI_20002],
    });
    expect(resultat.statut === "refuse" && resultat.message).toMatch(/n'est pas permis/);
  });

  it("refuse un groupe inconnu de la session", () => {
    const resultat = ajusterHoraire(catalogueTest(), [], {
      requete: deuxCours(["C_10002", "C_20002"]),
      rang: 1,
      groupes: ["H2026_C_99999_1"],
    });
    expect(resultat.statut === "refuse" && resultat.message).toMatch(/Groupe inconnu/);
  });
});
