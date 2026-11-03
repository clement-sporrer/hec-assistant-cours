import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { lireCsv } from "@/server/horaires/lire-csv";
import { lireHorairesHec } from "@/server/horaires/lire-horaires-hec";
import { CONTENU_EXEMPLE } from "@/data/horaires-exemple";

const EXPORT_HEC = [
  "﻿Intelligence d'affaires,,,,",
  ",,A-2026,H-2027,E-2027",
  '"60619\n",Analyse,"Mar. de 12:00 à 15:00\nMar. de 18:45 à 21:45",Mar. de 15:30 à 18:30,-',
  "60701,Technologies,-,,Lun. de 18:45 à 21:45 + Jeu. de 18:45 à 21:45",
  "99999,Hors catalogue,Lun. de 08:30 à 11:30,-,-",
  "60600,Exploitation,Lundi matin,-,-",
].join("\r\n");

const CONNUS = new Set(["60619", "60701", "60600"]);

describe("lecture CSV", () => {
  it("garde les retours à la ligne et les guillemets doublés d'une cellule", () => {
    expect(lireCsv('a,"b\nc","d ""e"""\n1,2,3')).toEqual([
      ["a", "b\nc", 'd "e"'],
      ["1", "2", "3"],
    ]);
  });
});

describe("lecture de l'export HEC", () => {
  const lus = lireHorairesHec(EXPORT_HEC, CONNUS);

  it("trouve les sessions de l'en-tête", () => {
    expect(lus.sessions).toEqual(["A2026", "H2027", "E2027"]);
  });

  it("fait un groupe par ligne de cellule, provisoire et numéroté", () => {
    const groupes = lus.groupes.filter((g) => g.session_id === "A2026" && g.cours_id === "C_60619");
    expect(groupes.map((g) => [g.numero, g.est_provisoire, g.seances[0]?.debut])).toEqual([
      ["1", true, "12:00"],
      ["2", true, "18:45"],
    ]);
  });

  it("joint les séances d'un même groupe séparées par +", () => {
    const groupe = lus.groupes.find((g) => g.id === "E2027_60701_G1");
    expect(groupe?.seances.map((s) => s.jour_iso)).toEqual([1, 4]);
  });

  it("signale les codes inconnus sans lire leurs horaires", () => {
    expect(lus.codesInconnus).toEqual(["99999"]);
  });

  it("signale une cellule illisible sans rien deviner", () => {
    expect(lus.erreurs).toEqual([expect.stringContaining("60600")]);
    expect(lus.groupes.some((g) => g.cours_id === "C_60600")).toBe(false);
  });

  it("refuse un fichier sans colonne de session", () => {
    expect(lireHorairesHec("60619,Analyse,Mar. de 12:00 à 15:00", CONNUS).erreurs).toHaveLength(1);
  });

  const lireExport = (fichier: string) =>
    lireHorairesHec(
      readFileSync(path.join(process.cwd(), "data", "raw", fichier), "utf-8"),
      new Set(["60619", "60701", "60602", "60600", "60105"]),
    );

  it("lit sans erreur l'export HEC actuel", () => {
    const reel = lireExport("horaire_A2025-E2026.csv");
    expect(reel.erreurs).toEqual([]);
    expect(reel.groupes.length).toBeGreaterThan(5);
  });

  it("refuse l'ancien format sans heure de fin plutôt que supposer une durée", () => {
    const ancien = lireExport("horaire_A2024-E2025.csv");
    expect(ancien.erreurs.length).toBeGreaterThan(0);
    expect(ancien.groupes.every((g) => g.seances.every((s) => s.fin !== null))).toBe(true);
  });
});

describe("fichier d'exemple proposé à la direction", () => {
  const lus = lireHorairesHec(CONTENU_EXEMPLE, new Set(["60619", "60701"]));

  it("se lit sans erreur ni code inconnu", () => {
    expect(lus.sessions).toEqual(["H2027", "E2027"]);
    expect(lus.erreurs).toEqual([]);
    expect(lus.codesInconnus).toEqual([]);
    expect(lus.groupes.length).toBeGreaterThan(0);
  });
});
