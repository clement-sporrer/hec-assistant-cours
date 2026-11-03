import { describe, expect, it } from "vitest";
import type { TraceRecherche } from "@/domain/statistiques";
import { recommanderAvecTrace } from "@/server/moteur/recommander";
import { agregerTraces } from "@/server/statistiques/agreger";
import { construireTrace } from "@/server/statistiques/trace";
import { catalogueTest, profilTest, regleTest, requeteTest } from "@/test/moteur/fixture";

const MAINTENANT = new Date("2026-10-29T12:00:00Z");

function tracer(...args: Parameters<typeof requeteTest>) {
  const requete = requeteTest(...args);
  const { reponse, coursRetenusParRegles } = recommanderAvecTrace(
    catalogueTest(),
    [regleTest()],
    requete,
  );
  return construireTrace(requete, reponse, coursRetenusParRegles, MAINTENANT);
}

describe("trace anonyme d'une recherche", () => {
  it("ne garde aucune donnée du dossier de l'étudiant", () => {
    const profil = profilTest({ cours_reussis: ["C_10001"] });
    const trace = tracer({}, { profil });
    expect(JSON.stringify(trace)).not.toContain("C_10001");
    expect(Object.keys(trace).sort()).toEqual([
      "causes_decisives",
      "cours_proposes",
      "cours_retenus_par_regles",
      "nombre_cours_demandes",
      "nombre_cours_obtenus",
      "programme",
      "session_cible",
      "statut",
      "survenue_le",
    ]);
  });

  it("note les cours proposés et ceux qu'une règle retient", () => {
    const trace = tracer();
    expect(trace.statut).toBe("scenarios_disponibles");
    expect(trace.cours_proposes.length).toBeGreaterThan(0);
    expect(trace.cours_retenus_par_regles).toEqual(["60701"]);
  });

  it("compte une variante anglaise retenue sous le code de son cours", () => {
    const requete = requeteTest();
    const { reponse } = recommanderAvecTrace(catalogueTest(), [], requete);
    expect(
      construireTrace(requete, reponse, ["10002A", "10002"], MAINTENANT).cours_retenus_par_regles,
    ).toEqual(["10002"]);
  });

  it("note la contrainte décisive quand aucun horaire n'existe", () => {
    const trace = tracer({ cours_imposes: ["C_60701"] });
    expect(trace.statut).toBe("aucune_solution");
    expect(trace.causes_decisives.length).toBeGreaterThan(0);
  });
});

const trace = (extra: Partial<TraceRecherche>): TraceRecherche => ({
  survenue_le: MAINTENANT.toISOString(),
  programme: "msc",
  session_cible: "H2027",
  statut: "scenarios_disponibles",
  nombre_cours_demandes: 3,
  nombre_cours_obtenus: 3,
  cours_proposes: [],
  cours_retenus_par_regles: [],
  causes_decisives: [],
  ...extra,
});

describe("agrégation du tableau de bord", () => {
  it("compte les recherches sans solution et les horaires incomplets", () => {
    const stats = agregerTraces(
      [
        trace({ statut: "aucune_solution", nombre_cours_obtenus: 0 }),
        trace({ nombre_cours_obtenus: 2 }),
        trace({}),
      ],
      30,
    );
    expect([stats.total, stats.sans_solution, stats.incompletes]).toEqual([3, 1, 1]);
  });

  it("classe les cours du plus au moins proposé", () => {
    const stats = agregerTraces(
      [trace({ cours_proposes: ["60600", "60602"] }), trace({ cours_proposes: ["60602"] })],
      30,
    );
    expect(stats.cours_proposes).toEqual([
      { libelle: "60602", nombre: 2 },
      { libelle: "60600", nombre: 1 },
    ]);
  });

  it("nomme les cours par leur titre quand il est connu", () => {
    const stats = agregerTraces(
      [trace({ cours_proposes: ["60600"] })],
      30,
      new Map([["60600", "Data mining"]]),
    );
    expect(stats.cours_proposes[0]?.libelle).toBe("60600 Data mining");
  });

  it("renvoie des classements vides sans recherche", () => {
    const stats = agregerTraces([], 7);
    expect([stats.total, stats.cours_proposes.length]).toEqual([0, 0]);
  });
});

describe("adoption et erreurs évitées", () => {
  it("compte les scénarios gardés et les recherches où un préalable manquant a été retenu", () => {
    const garde = {
      programme: "msc",
      session_cible: "H2027",
      rang: 1,
      survenue_le: MAINTENANT.toISOString(),
    };
    const stats = agregerTraces(
      [trace({ cours_retenus_par_regles: ["60629"] }), trace({})],
      30,
      new Map(),
      new Map(),
      [garde, garde],
      [{ programme: "msc", survenue_le: MAINTENANT.toISOString() }],
    );
    expect([stats.scenarios_gardes, stats.prealables_evites, stats.profils_crees]).toEqual([
      2, 1, 1,
    ]);
  });

  it("dit le compte des profils indisponible au lieu de compter zéro", () => {
    const stats = agregerTraces([trace({})], 30, new Map(), new Map(), [], null);
    expect(stats.profils_crees).toBeNull();
  });
});
