import { describe, expect, it } from "vitest";
import type { Preferences } from "@/domain/preferences";
import type { Reponse } from "@/domain/recommandation";
import { classerParInteret } from "@/server/moteur/pertinence/classer";
import { construireIndexCours } from "@/server/moteur/pertinence/index-cours";
import type { PertinenceInterets } from "@/server/moteur/pertinence/types";
import { planifier } from "@/server/moteur/plan/planifier";
import { recommander } from "@/server/moteur/recommander";
import { catalogueTest, profilTest, requeteTest } from "@/test/moteur/fixture";

// C_20001 est une option de spécialisation qu'un obligatoire devance tant que le sujet ne la pousse pas.
const DESCRIPTIONS = {
  "20001": {
    titre: "Marketing numérique",
    description: "Stratégie de marketing numérique, médias sociaux et analytique web.",
  },
  "20002": { titre: "Décision", description: "Modèles de décision sous incertitude." },
  "10001": { titre: "Fondements", description: "Introduction aux méthodes de gestion." },
};
const pertinencesDe = (texte: string) =>
  classerParInteret(construireIndexCours(DESCRIPTIONS), texte);

const interets = (texte: string): Preferences["interets"] => ({
  texte,
});

const executer = (
  preferences: Partial<Preferences>,
  pertinences: PertinenceInterets | null,
): Reponse => recommander(catalogueTest(), [], requeteTest(preferences), pertinences);

function scenarios(reponse: Reponse) {
  if (reponse.statut !== "scenarios_disponibles") throw new Error(`Statut : ${reponse.statut}`);
  return reponse.scenarios;
}
const idsProposes = (reponse: Reponse) =>
  scenarios(reponse).flatMap((s) => s.cours.map((c) => c.id));

const DEUX_COURS = { nombre_cours: { valeur: 2, imperatif: true } };

describe("recommander : sujet libre", () => {
  it("fait monter le cours dont la description recoupe le sujet, et dit pourquoi", () => {
    const preferences = {
      ...DEUX_COURS,
      priorite: "interets" as const,
      interets: interets("marketing numérique"),
    };
    const reponse = executer(preferences, pertinencesDe("marketing numérique"));
    const cours = scenarios(reponse)[0]!.cours.find((c) => c.id === "C_20001");
    expect(cours).toBeDefined();
    expect(cours?.raisons[0]).toContain("recoupe votre sujet « marketing numérique »");
    expect(cours?.raisons.join(" ")).toContain("Dans sa description");
  });

  it("n'écarte aucun cours : sans correspondance, les mêmes cours restent proposés", () => {
    const avec = executer(
      { ...DEUX_COURS, interets: interets("astronomie") },
      pertinencesDe("astronomie"),
    );
    const sans = executer(DEUX_COURS, null);
    expect(idsProposes(avec)).toEqual(idsProposes(sans));
  });

  it("garde chaque cours proposé sans sujet disponible, même quand un autre correspond", () => {
    const sans = new Set(
      idsProposes(executer({ nombre_cours: { valeur: 5, imperatif: true } }, null)),
    );
    const avec = new Set(
      idsProposes(
        executer(
          {
            nombre_cours: { valeur: 5, imperatif: true },
            interets: interets("marketing numérique"),
          },
          pertinencesDe("marketing numérique"),
        ),
      ),
    );
    expect(avec).toEqual(sans);
  });

  it("pèse plus quand la priorité va aux intérêts que dans le cas contraire", () => {
    const base = { ...DEUX_COURS, interets: interets("marketing numérique") };
    expect(idsProposes(executer(base, pertinencesDe("marketing numérique")))).not.toContain(
      "C_20001",
    );
    expect(
      idsProposes(
        executer({ ...base, priorite: "interets" }, pertinencesDe("marketing numérique")),
      ),
    ).toContain("C_20001");
  });

  it("signale un cours sans description publique, sans le pénaliser", () => {
    const reponse = executer(
      { nombre_cours: { valeur: 5, imperatif: true }, interets: interets("marketing numérique") },
      pertinencesDe("marketing numérique"),
    );
    const proposes = scenarios(reponse).flatMap((s) => s.cours);
    const sansDescription = proposes.filter((c) => !(c.code in DESCRIPTIONS));
    expect(sansDescription.length).toBeGreaterThan(0);
    for (const cours of sansDescription)
      expect(cours.remarques).toContain(
        "Pas de description publique : vos intérêts n'ont pas pu être comparés à ce cours",
      );
  });

  it("avertit quand aucun cours proposé ne recoupe le sujet", () => {
    const reponse = executer(
      { ...DEUX_COURS, interets: interets("astronomie") },
      pertinencesDe("astronomie"),
    );
    if (reponse.statut !== "scenarios_disponibles") throw new Error("scénarios attendus");
    expect(reponse.avertissements.join(" ")).toContain(
      "Aucun cours proposé ne recoupe votre sujet « astronomie »",
    );
  });

  it("avertit quand les descriptions n'ont pas pu être lues, au lieu d'ignorer le sujet en silence", () => {
    const reponse = executer({ ...DEUX_COURS, interets: interets("marketing") }, null);
    if (reponse.statut !== "scenarios_disponibles") throw new Error("scénarios attendus");
    expect(reponse.avertissements.join(" ")).toContain(
      "n'ont pas pu être comparés aux descriptions",
    );
  });

  it("ne dit rien quand l'étudiant n'a donné aucun sujet", () => {
    const reponse = executer(DEUX_COURS, null);
    if (reponse.statut !== "scenarios_disponibles") throw new Error("scénarios attendus");
    expect(reponse.avertissements.join(" ")).not.toContain("sujet");
  });

  it("donne la même réponse pour la même requête", () => {
    const preferences = { ...DEUX_COURS, interets: interets("marketing numérique") };
    expect(executer(preferences, pertinencesDe("marketing numérique"))).toEqual(
      executer(preferences, pertinencesDe("marketing numérique")),
    );
  });
});

describe("planifier : sujet libre", () => {
  const demande = (texte: string) => ({
    profil: profilTest(),
    preferences: {
      ...requeteTest().preferences,
      nombre_cours: { valeur: 2, imperatif: true },
      priorite: "interets" as const,
      interets: { texte },
    },
    session_depart: "H2027",
    est_ete_inclus: false,
  });
  const codesDeLaPremiereSession = (plan: ReturnType<typeof planifier>) =>
    plan.sessions[0]!.cours.map((c) => c.code);

  it("tient compte du sujet : le cours qui s'en rapproche entre dans la première session", () => {
    const d = demande("marketing numérique");
    const sans = planifier(catalogueTest(), [], d);
    const avec = planifier(catalogueTest(), [], d, [], pertinencesDe("marketing numérique"));
    expect(codesDeLaPremiereSession(sans)).not.toContain("20001");
    expect(codesDeLaPremiereSession(avec)).toContain("20001");
  });
});
