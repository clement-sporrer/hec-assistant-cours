import { describe, expect, it } from "vitest";
import type { ProgrammeOfficiel } from "@/domain/programmes";
import { remplissageDeLEcole, remplissageDuProgramme } from "@/server/statistiques/remplissage";

type Groupe = ProgrammeOfficiel["groupes"][number];

const groupe = (
  code: string,
  numero: string,
  places: { capacite: number; restantes: number } | null,
  statut: Groupe["statut"] = "ouvert",
  session_id = "A2026",
): Groupe => ({
  id: `${session_id}_${code}_${numero}`,
  cours_id: `C_${code}`,
  session_id,
  numero,
  numero_classe: "1",
  est_provisoire: false,
  statut,
  places: places && { ...places, est_liste_attente: statut === "liste_attente" },
  // Comme à la collecte : liste d'attente = complet ; capacité mesurable entre 5 et 200.
  est_complet: statut === "liste_attente",
  est_mesurable:
    statut !== "liste_attente" && places !== null && places.capacite >= 5 && places.capacite <= 200,
  lieu: null,
  seances: [],
  seances_ponctuelles: [],
  dates: [],
});

const programme = (groupes: Groupe[]): ProgrammeOfficiel => ({
  id: "test",
  titre: "Programme test",
  type: "maitrise",
  version: "2026-2027",
  url: "https://exemple.test",
  credits_total: 45,
  source: "test",
  extrait_le: "2026-11-02",
  parcours: [
    {
      nom: null,
      blocs: [
        {
          id: "obligatoires",
          nom: "Obligatoires",
          nature: "obligatoire_programme",
          nature_source: "titre",
          credits_min: 3,
          credits_max: 3,
          codes: ["10001"],
        },
      ],
    },
  ],
  cours: [{ code: "10001", titre: "Cours un", credits: 3, langue: "fr" }],
  equivalences: [],
  sessions: [],
  groupes,
  prealables: [],
});

const ligne = (groupes: Groupe[], code = "10001") =>
  remplissageDuProgramme(programme(groupes), "A2026").cours.find((c) => c.code === code)!;

describe("inscriptions réelles par cours", () => {
  it("additionne les inscrits et les places des groupes d'un cours et de sa version anglaise", () => {
    const cours = ligne([
      groupe("10001", "J01", { capacite: 40, restantes: 10 }),
      groupe("10001A", "J02", { capacite: 30, restantes: 5 }),
    ]);
    expect(cours).toMatchObject({ groupes: 2, inscrits: 55, places: 70, signal: "equilibre" });
    expect(cours.est_obligatoire).toBe(true);
  });

  it("ne compte pas une liste d'attente comme un groupe vide : le groupe est complet", () => {
    const cours = ligne([
      groupe("10001", "J01", { capacite: 5, restantes: 5 }, "liste_attente"),
      groupe("10001", "J02", { capacite: 40, restantes: 1 }),
    ]);
    expect(cours).toMatchObject({
      groupes_complets: 1,
      inscrits: 39,
      places: 40,
      signal: "sature",
    });
  });

  it("signale un cours dont moins de la moitié des places est prise", () => {
    expect(ligne([groupe("10001", "J01", { capacite: 40, restantes: 30 })]).signal).toBe(
      "sous_utilise",
    );
  });

  it("ne mesure pas une capacité sans plafond réel ni un groupe sans places publiées", () => {
    expect(ligne([groupe("10001", "J01", { capacite: 999, restantes: 900 })])).toMatchObject({
      inscrits: null,
      signal: "non_mesure",
    });
    expect(ligne([groupe("10001", "J01", null, "ferme")]).signal).toBe("non_mesure");
  });

  it("ne lit que la session demandée et place les cours complets en tête", () => {
    const r = remplissageDuProgramme(
      programme([
        groupe("20001", "J01", { capacite: 40, restantes: 20 }),
        groupe("10001", "J01", { capacite: 40, restantes: 0 }),
        groupe("30001", "J01", { capacite: 40, restantes: 0 }, "ouvert", "H2027"),
      ]),
      "A2026",
    );
    expect(r.cours.map((c) => c.code)).toEqual(["10001", "20001"]);
    expect(r).toMatchObject({ inscrits: 60, places: 80, groupes: 2 });
  });
});

describe("inscriptions réelles de l'école", () => {
  const partage = groupe("10001", "J01", { capacite: 40, restantes: 0 });
  const a = {
    ...programme([partage, groupe("20001", "J01", { capacite: 40, restantes: 30 })]),
    id: "a",
  };
  const b = { ...programme([partage]), id: "b", titre: "Autre programme" };
  const ecole = remplissageDeLEcole([a, b], "A2026");

  it("compte une fois un groupe partagé entre deux programmes", () => {
    expect(ecole).toMatchObject({ groupes: 2, inscrits: 50, places: 80, groupes_sous_moitie: 1 });
  });

  it("donne une ligne par programme, le cours partagé compté dans chacun", () => {
    expect(ecole.programmes.map((p) => [p.id, p.cours_complets, p.obligatoires_complets])).toEqual([
      ["b", 1, 1],
      ["a", 1, 1],
    ]);
  });

  it("écarte un programme sans groupe cette session", () => {
    expect(remplissageDeLEcole([a], "E2027").programmes).toEqual([]);
  });
});
