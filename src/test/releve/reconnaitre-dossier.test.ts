import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { listerCoursParProgramme } from "@/server/catalogue/programmes/charger-programme.server";
import { extraireTexte } from "@/server/releve/extraire-texte.server";
import { pdfDeTest } from "@/test/releve/pdf-de-test";
import { lignesReleveHec, RELEVE_MSC_IA } from "@/test/releve/releve-hec-anonyme";
import {
  admissionDuReleve,
  programmeDuReleve,
  reconnaitreDossier,
  type ProgrammeCandidat,
} from "@/server/releve/reconnaitre-dossier";

const PROGRAMMES: ProgrammeCandidat[] = [
  {
    id: "maitrise-ia",
    type: "maitrise",
    titre: "Maîtrise en gestion (M. Sc.) – intelligence d’affaires",
    codes: ["60600", "60602", "60602A", "60701"],
  },
  {
    id: "dess-ia",
    type: "dess",
    titre: "D.E.S.S. en gestion – intelligence d’affaires",
    codes: ["60600", "60602", "60701"],
  },
  {
    id: "maitrise-finance",
    type: "maitrise",
    titre: "Maîtrise en gestion (M. Sc.) – finance",
    codes: ["60600", "60201"],
  },
];

describe("admissionDuReleve", () => {
  it("prend le premier trimestre du relevé, quel que soit l'ordre du texte", () => {
    const texte = "Hiver 2026\n60602 Cours B\nAutomne 2025\n60600 Cours A";
    expect(admissionDuReleve(texte)).toEqual({ annee_admission: 2025, saison_entree: "automne" });
  });

  it("lit une admission à l'hiver, avec ou sans accent sur l'été", () => {
    expect(admissionDuReleve("ETE 2026 ... Hiver 2026")).toEqual({
      annee_admission: 2026,
      saison_entree: "hiver",
    });
  });

  it("ne devine rien sans trimestre", () => {
    expect(admissionDuReleve("60600 Cours A 3,0")).toEqual({
      annee_admission: null,
      saison_entree: null,
    });
  });
});

describe("programmeDuReleve", () => {
  it("retient le programme dont le relevé contient le plus de cours", () => {
    const { programme } = programmeDuReleve("60600 A\n60201 B+", PROGRAMMES);
    expect(programme).toBe("maitrise-finance");
  });

  it("départage deux programmes aux mêmes cours par le titre écrit sur le relevé", () => {
    const texte = "Maîtrise en gestion - Intelligence d'affaires\n60600 A\n60602A B\n60701 A-";
    expect(programmeDuReleve(texte, PROGRAMMES).programme).toBe("maitrise-ia");
  });

  it("ne choisit pas entre deux programmes à égalité : il les propose", () => {
    const resultat = programmeDuReleve("60600 A\n60602 B\n60701 A-", PROGRAMMES);
    expect(resultat.programme).toBeNull();
    expect(resultat.candidats.slice(0, 2).sort()).toEqual(["dess-ia", "maitrise-ia"]);
  });

  it("ne propose rien quand aucun cours connu n'apparaît", () => {
    expect(programmeDuReleve("Matricule 11234567", PROGRAMMES)).toEqual({
      programme: null,
      candidats: [],
    });
  });
});

// Sur les 153 programmes publiés : un relevé de M. Sc. en intelligence d'affaires ne se confond avec aucun autre.
const aLesProgrammes = existsSync("data/clean/programmes/index.json");
describe.skipIf(!aLesProgrammes)("relevé face aux programmes publiés", () => {
  const LIGNES = [
    "Releve de notes",
    "Maitrise en gestion (M. Sc.) - intelligence d'affaires",
    "Automne 2025",
    "60600 A",
    "60602 B+",
    "Hiver 2026",
    "60629 A-",
  ];

  it("lit le programme et l'admission dans un PDF", async () => {
    const texte = await extraireTexte(pdfDeTest(LIGNES));
    const dossier = reconnaitreDossier(texte, await listerCoursParProgramme());
    expect(dossier.programme).toBe("maitrise-intelligence-affaires");
    expect(dossier.annee_admission).toBe(2025);
    expect(dossier.saison_entree).toBe("automne");
  });

  it("propose des candidats quand le titre manque", async () => {
    const texte = await extraireTexte(pdfDeTest(LIGNES.filter((l) => !l.startsWith("Maitrise"))));
    const dossier = reconnaitreDossier(texte, await listerCoursParProgramme());
    expect(dossier.candidats.length).toBeGreaterThan(0);
  });
});

describe.skipIf(!aLesProgrammes)("relevé non officiel de HEC, format réel", () => {
  const lire = async (lignes: string[]) =>
    reconnaitreDossier(await extraireTexte(pdfDeTest(lignes)), await listerCoursParProgramme());

  it("lit le programme écrit sur le relevé, pas un programme voisin aux mêmes cours", async () => {
    const dossier = await lire(RELEVE_MSC_IA);
    expect(dossier.programme).toBe("maitrise-intelligence-affaires");
    expect(dossier.annee_admission).toBe(2026);
    expect(dossier.saison_entree).toBe("automne");
  });

  it("distingue le D.E.S.S. de la maîtrise du même nom", async () => {
    const dossier = await lire(
      lignesReleveHec("D.E.S.S. Intelligence d'affaires", {
        "Hiver 2026": ["MATH 60602 Analyse 3.0 A"],
      }),
    );
    expect(dossier.programme).toBe("dess-gestion-intelligence-affaires");
    expect(dossier.saison_entree).toBe("hiver");
  });

  it("retient le programme en cours et son premier trimestre après un changement de programme", async () => {
    const lignes = [
      ...lignesReleveHec("D.E.S.S. Intelligence d'affaires", {
        "Automne 2024": ["MATH 60602 Analyse 3.0 A"],
      }),
      ...lignesReleveHec("M.Sc. Intelligence d'affaires", {
        "Automne 2025": ["MATH 60619 Analyse 3.0 A"],
        "Hiver 2026": ["MATH 60600 Techniques 3.0 **"],
      }),
    ];
    const dossier = await lire(lignes);
    expect(dossier.programme).toBe("maitrise-intelligence-affaires");
    expect(dossier.annee_admission).toBe(2025);
  });
});
