import { describe, expect, it } from "vitest";
import { scorerBm25 } from "@/server/moteur/pertinence/lexique/bm25";
import { classerParInteret, ordreDePertinence } from "@/server/moteur/pertinence/classer";
import { termesDeRequete } from "@/server/moteur/pertinence/lexique/expansion";
import { meilleurExtrait, termesCommuns } from "@/server/moteur/pertinence/explication";
import { construireIndexCours } from "@/server/moteur/pertinence/lexique/index-cours";
import { lirePertinence, SEUIL_PERTINENCE } from "@/server/moteur/pertinence/lecture";
import { termesDuTexte } from "@/server/moteur/pertinence/lexique/normalisation";
import { racine } from "@/server/moteur/pertinence/lexique/racines";

const FICHES = {
  "60001": {
    titre: "Apprentissage automatique appliqué à la finance",
    description:
      "Ce cours présente les modèles d'apprentissage automatique. Il les applique aux données de marché et au risque de crédit.",
  },
  "60002": {
    titre: "Gouvernance des données",
    description:
      "Politiques, rôles et contrôles pour protéger et gérer les données de l'organisation. La qualité des données y est centrale.",
  },
  "60003A": {
    titre: "Machine Learning for Business",
    description: "An introduction to machine learning methods and their use in decision making.",
  },
  "60004": {
    titre: "Marketing de détail",
    description: "Gestion d'un point de vente et de l'expérience client.",
  },
};
const indexTest = () => construireIndexCours(FICHES);

describe("pertinence : normalisation et racines", () => {
  it("ignore accents, casse et mots vides", () => {
    expect(termesDuTexte("Les Données de l'Éthique").map((t) => t.mot)).toEqual([
      "donnees",
      "ethique",
    ]);
  });

  it("rapproche pluriels et dérivés courants", () => {
    expect(racine("donnees")).toBe(racine("donnee"));
    expect(racine("modeles")).toBe(racine("modele"));
    expect(racine("marches")).toBe(racine("marche"));
    expect(racine("analyses")).toBe(racine("analyse"));
  });

  it("ne réduit jamais un mot court à une racine trop brève", () => {
    expect(racine("bus")).toBe("bus");
    expect(racine("gens").length).toBeGreaterThanOrEqual(3);
  });
});

describe("pertinence : synonymes", () => {
  it("ajoute les expressions équivalentes à poids réduit, sans toucher aux mots de l'étudiant", () => {
    const termes = termesDeRequete("apprentissage automatique");
    const direct = termes.filter((t) => t.poids === 1).map((t) => t.racine);
    const equivalents = termes.filter((t) => t.poids < 1).map((t) => t.racine);
    expect(direct).toEqual(termesDuTexte("apprentissage automatique").map((t) => t.racine));
    expect(equivalents).toContain(racine("machine"));
    expect(equivalents).toContain(racine("learning"));
  });

  it("n'ajoute rien quand aucune expression connue n'apparaît", () => {
    expect(termesDeRequete("gestion de la logistique").every((t) => t.poids === 1)).toBe(true);
  });
});

describe("pertinence : classement", () => {
  it("place en premier le cours dont la description parle du sujet", () => {
    const ordre = ordreDePertinence(classerParInteret(indexTest(), "gouvernance des données"));
    expect(ordre[0]).toBe("60002");
  });

  it("trouve un cours écrit dans l'autre langue grâce aux synonymes", () => {
    const ordre = ordreDePertinence(classerParInteret(indexTest(), "apprentissage automatique"));
    expect(ordre.slice(0, 2).sort()).toEqual(["60001", "60003A"]);
  });

  it("donne 1 au meilleur cours et moins aux autres", () => {
    const { parCode } = classerParInteret(indexTest(), "apprentissage automatique");
    expect(parCode.get("60001")?.score).toBe(1);
    for (const p of parCode.values()) expect(p.score).toBeLessThanOrEqual(1);
  });

  it("ne retourne rien pour un sujet vide ou sans mot connu", () => {
    expect(classerParInteret(indexTest(), "   ").parCode.size).toBe(0);
    expect(classerParInteret(indexTest(), "zzzz qqqq").parCode.size).toBe(0);
  });

  it("est déterministe : même sujet, même résultat", () => {
    const a = ordreDePertinence(classerParInteret(indexTest(), "données et finance"));
    const b = ordreDePertinence(classerParInteret(indexTest(), "données et finance"));
    expect(a).toEqual(b);
  });

  it("départage les égalités par numéro de cours", () => {
    const index = construireIndexCours({
      "70002": { titre: "Risque", description: "Le risque." },
      "70001": { titre: "Risque", description: "Le risque." },
    });
    expect(ordreDePertinence(classerParInteret(index, "risque"))).toEqual(["70001", "70002"]);
  });

  it("ne score que les cours qui partagent un terme avec le sujet", () => {
    const scores = scorerBm25(indexTest().bm25, [racine("gouvernance")]);
    expect([...scores.keys()]).toEqual(["60002"]);
  });
});

describe("pertinence : lecture par cours", () => {
  const pertinences = classerParInteret(indexTest(), "gouvernance des données");

  it("signale un cours proche, avec ses termes et une phrase de sa description", () => {
    const lecture = lirePertinence(pertinences, "60002");
    expect(lecture.statut).toBe("proche");
    if (lecture.statut !== "proche") return;
    expect(lecture.pertinence.termes).toEqual(["gouvernance", "données"]);
    expect(lecture.pertinence.extrait).toContain("données");
  });

  it("distingue un cours décrit mais hors sujet d'un cours sans description", () => {
    expect(lirePertinence(pertinences, "60004").statut).toBe("hors_sujet");
    expect(lirePertinence(pertinences, "99999").statut).toBe("sans_description");
  });

  it("lit la version anglaise d'un cours sur la fiche française quand elle n'a pas la sienne", () => {
    expect(lirePertinence(pertinences, "60002A").statut).toBe("proche");
  });

  it("n'accorde rien sous le seuil", () => {
    expect(SEUIL_PERTINENCE).toBeGreaterThan(0);
    const faible = {
      ...pertinences,
      parCode: new Map([
        [
          "60004",
          {
            score: SEUIL_PERTINENCE - 0.01,
            termes: [],
            extrait: null,
            origine: { type: "sujet" as const, libelle: "x" },
          },
        ],
      ]),
    };
    expect(lirePertinence(faible, "60004").statut).toBe("hors_sujet");
  });
});

describe("pertinence : explication", () => {
  it("garde les mots de l'étudiant avec leurs accents, sans doublon", () => {
    expect(termesCommuns("Données, données et gouvernance", "La gouvernance des donnees")).toEqual([
      "données",
      "gouvernance",
    ]);
  });

  it("cite la phrase qui recoupe le plus de termes, telle que publiée", () => {
    const extrait = meilleurExtrait("risque de crédit", FICHES["60001"].description);
    expect(extrait).toBe("Il les applique aux données de marché et au risque de crédit.");
  });

  it("coupe une longue phrase sans casser un mot", () => {
    const longue = `Le risque ${"très ".repeat(80)}grand.`;
    const extrait = meilleurExtrait("risque", longue) as string;
    expect(extrait.length).toBeLessThanOrEqual(181);
    expect(extrait.endsWith("…")).toBe(true);
  });

  it("ne cite rien quand aucune phrase ne recoupe le sujet", () => {
    expect(meilleurExtrait("astronomie", FICHES["60001"].description)).toBeNull();
  });
});
