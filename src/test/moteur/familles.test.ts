import { describe, expect, it } from "vitest";
import { FAMILLES_INTERETS, familleParId } from "@/data/familles-interets";
import type { Preferences } from "@/domain/preferences";
import { preferencesSchema } from "@/domain/preferences";
import type { Reponse } from "@/domain/recommandation";
import {
  COURS_PAR_FAMILLE_MIN,
  coursDeLaFamille,
  famillesDisponibles,
} from "@/server/moteur/pertinence/familles";
import { pertinencesDesInterets } from "@/server/moteur/pertinence/fusion";
import { construireIndexCours } from "@/server/moteur/pertinence/index-cours";
import { recommander } from "@/server/moteur/recommander";
import { catalogueTest, requeteTest } from "@/test/moteur/fixture";

// Corpus minimal : trois cours de marketing, deux de finance, un hors sujet.
const DESCRIPTIONS = {
  "20001": {
    titre: "Marketing numérique",
    description:
      "Stratégie de marketing numérique : marque, consommateur et vente en ligne. Le client est au centre.",
  },
  "20002": {
    titre: "Comportement du consommateur",
    description: "Le consommateur, la marque et la publicité : marketing et communication.",
  },
  "20003": {
    titre: "Marketing de détail",
    description: "Commerce de détail, marketing, distribution et expérience client.",
  },
  "10001": {
    titre: "Finance",
    description: "Financement, investissement et portefeuille sur les marchés financiers.",
  },
  "10002": {
    titre: "Gestion de portefeuille",
    description: "Investissement, portefeuille d'actions et obligations, risque financier.",
  },
  "30001": { titre: "Histoire de l'art", description: "Peinture et sculpture." },
};
const index = () => construireIndexCours(DESCRIPTIONS);
const MARKETING = familleParId("marketing")!;

describe("familles d'intérêts : données", () => {
  it("a des identifiants uniques et des facettes non vides", () => {
    const ids = FAMILLES_INTERETS.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const f of FAMILLES_INTERETS) {
      expect(f.libelle, f.id).not.toBe("");
      expect(f.facettes.length, f.id).toBeGreaterThan(0);
    }
  });

  it("reste un choix lisible : entre 12 et 20 familles", () => {
    expect(FAMILLES_INTERETS.length).toBeGreaterThanOrEqual(12);
    expect(FAMILLES_INTERETS.length).toBeLessThanOrEqual(20);
  });
});

describe("familles d'intérêts : appartenance", () => {
  it("range les cours de marketing dans la famille marketing, pas les autres", () => {
    const membres = [...coursDeLaFamille(index(), MARKETING).keys()];
    expect(membres).toEqual(expect.arrayContaining(["20001", "20002", "20003"]));
    expect(membres).not.toContain("30001");
    expect(membres).not.toContain("10001");
  });

  it("est déterministe : même famille, même ordre et mêmes scores", () => {
    const a = [...coursDeLaFamille(index(), MARKETING)].map(([c, p]) => [c, p.score]);
    const b = [...coursDeLaFamille(index(), MARKETING)].map(([c, p]) => [c, p.score]);
    expect(a).toEqual(b);
  });

  it("porte l'origine famille et une phrase de la description", () => {
    const pertinence = coursDeLaFamille(index(), MARKETING).get("20003");
    expect(pertinence?.origine).toEqual({ type: "famille", libelle: MARKETING.libelle });
    expect(pertinence?.extrait).toContain("marketing");
  });
});

describe("familles d'intérêts : disponibles pour un programme", () => {
  it("propose une famille qui a assez de cours dans le programme, avec leur nombre", () => {
    const familles = famillesDisponibles(index(), ["20001", "20002", "20003", "30001"]);
    expect(familles.find((f) => f.id === "marketing")?.nombre_cours).toBe(3);
  });

  it("masque une famille sans assez de cours dans le programme", () => {
    const programmeSansMarketing = ["10001", "10002", "30001"];
    const ids = famillesDisponibles(index(), programmeSansMarketing).map((f) => f.id);
    expect(ids).not.toContain("marketing");
    expect(ids).toContain("finance");
  });

  it("masque une famille qui n'a qu'un cours de moins que le minimum", () => {
    const codes = ["20001", "30001"];
    expect(COURS_PAR_FAMILLE_MIN).toBeGreaterThan(1);
    expect(famillesDisponibles(index(), codes).map((f) => f.id)).not.toContain("marketing");
  });

  it("ne propose rien pour un programme sans description lue", () => {
    expect(famillesDisponibles(index(), ["99998", "99999"])).toEqual([]);
  });

  it("compte la version anglaise d'un cours par la fiche française", () => {
    const ids = famillesDisponibles(index(), ["20001A", "20002A", "20003A"]).map((f) => f.id);
    expect(ids).toContain("marketing");
  });
});

describe("familles d'intérêts : fusion avec le sujet libre", () => {
  it("rend null quand l'étudiant n'a rien demandé", () => {
    expect(pertinencesDesInterets(index(), { texte: "  ", familles: [] })).toBeNull();
  });

  it("ignore une famille inconnue au lieu de casser un ancien brouillon", () => {
    expect(pertinencesDesInterets(index(), { familles: ["n_existe_plus"] })).toBeNull();
  });

  it("garde pour chaque cours la meilleure des origines", () => {
    const p = pertinencesDesInterets(index(), {
      texte: "peinture et sculpture",
      familles: ["marketing"],
    })!;
    expect(p.parCode.get("30001")?.origine.type).toBe("sujet");
    expect(p.parCode.get("20003")?.origine.type).toBe("famille");
    expect(p.familles).toEqual([MARKETING.libelle]);
  });
});

describe("recommander : familles d'intérêts", () => {
  const DEUX_COURS = { nombre_cours: { valeur: 2, imperatif: true } };
  const familles = (ids: string[]): Preferences["interets"] => ({
    domaines: [],
    etiquettes: [],
    familles: ids,
    texte: "",
    imperatif: false,
  });
  const executer = (preferences: Partial<Preferences>, ids: string[]): Reponse =>
    recommander(
      catalogueTest(),
      [],
      requeteTest({ ...preferences, interets: familles(ids) }),
      pertinencesDesInterets(index(), { familles: ids }),
    );
  const proposes = (reponse: Reponse) => {
    if (reponse.statut !== "scenarios_disponibles") throw new Error(reponse.statut);
    return reponse.scenarios.flatMap((s) => s.cours);
  };

  it("n'écarte aucun cours : mêmes cours proposés avec et sans famille", () => {
    const sans = recommander(catalogueTest(), [], requeteTest(DEUX_COURS));
    expect(proposes(executer(DEUX_COURS, ["marketing"])).map((c) => c.id)).toEqual(
      proposes(sans).map((c) => c.id),
    );
  });

  it("fait monter un cours de la famille et le justifie par la famille et sa description", () => {
    const reponse = executer({ ...DEUX_COURS, priorite: "interets" }, ["marketing"]);
    const cours = proposes(reponse).find((c) => c.code === "20001");
    expect(cours?.raisons[0]).toBe(
      `Famille « ${MARKETING.libelle} » : « ${DESCRIPTIONS["20001"].description.split(". ")[0]}. »`,
    );
  });

  it("donne la même réponse pour la même demande", () => {
    expect(executer(DEUX_COURS, ["marketing", "finance"])).toEqual(
      executer(DEUX_COURS, ["marketing", "finance"]),
    );
  });

  it("avertit quand aucun cours proposé n'est de la famille choisie", () => {
    const reponse = executer(DEUX_COURS, ["sport_culture"]);
    if (reponse.statut !== "scenarios_disponibles") throw new Error(reponse.statut);
    expect(reponse.avertissements.join(" ")).toContain("vos familles d'intérêts");
  });
});

describe("préférences : anciens brouillons", () => {
  it("relit des intérêts sans familles ni sujet", () => {
    const ancien = {
      ...requeteTest().preferences,
      interets: { domaines: [], etiquettes: [], imperatif: false },
    };
    expect(preferencesSchema.safeParse(ancien).success).toBe(true);
  });
});
