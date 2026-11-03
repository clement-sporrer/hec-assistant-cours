import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { classerParInteret, ordreDePertinence } from "@/server/moteur/pertinence/classer";
import { construireIndexCours, type FicheIndexee } from "@/server/moteur/pertinence/index-cours";
import { mesurer, moyenne } from "@/test/interets/metriques";

// Non-régression de la recherche par intérêt sur de vraies descriptions : bun run evaluer-interets détaille les mesures.
const CHEMIN_DESCRIPTIONS = "data/clean/descriptions-cours.json";
const DOSSIER = "src/test/interets";

interface Requete {
  id: string;
  requete: string;
  pertinents: string[];
}
const lireRequetes = (fichier: string) =>
  JSON.parse(readFileSync(`${DOSSIER}/${fichier}`, "utf-8")) as Requete[];

// Planchers sous les mesures du jour (calibrage 0,631 / 0,914 ; validation 0,563 / 0,636) : une baisse les fait échouer.
const PLANCHERS = {
  "requetes.json": { rappel5: 0.6, rr: 0.88 },
  "requetes-validation.json": { rappel5: 0.52, rr: 0.6 },
};

describe.skipIf(!existsSync(CHEMIN_DESCRIPTIONS))(
  "recherche par intérêt : jeu d'évaluation",
  () => {
    const index = construireIndexCours(
      JSON.parse(readFileSync(CHEMIN_DESCRIPTIONS, "utf-8")) as Record<string, FicheIndexee>,
    );
    const classer = (texte: string) => ordreDePertinence(classerParInteret(index, texte));

    it.each(Object.entries(PLANCHERS))("garde ses mesures sur %s", (fichier, plancher) => {
      const mesures = lireRequetes(fichier).map((r) =>
        mesurer(classer(r.requete), new Set(r.pertinents)),
      );
      expect(moyenne(mesures.map((m) => m.rappel5))).toBeGreaterThanOrEqual(plancher.rappel5);
      expect(moyenne(mesures.map((m) => m.rr))).toBeGreaterThanOrEqual(plancher.rr);
    });

    it("ne cite que des cours qui existent dans les descriptions", () => {
      for (const r of [
        ...lireRequetes("requetes.json"),
        ...lireRequetes("requetes-validation.json"),
      ])
        for (const code of r.pertinents)
          expect(index.fiches.has(code), `${r.id} : ${code}`).toBe(true);
    });

    it("donne le même ordre à chaque appel, requête après requête", () => {
      for (const r of lireRequetes("requetes.json"))
        expect(classer(r.requete)).toEqual(classer(r.requete));
    });

    it("propose au moins un cours pour chaque requête réaliste", () => {
      for (const r of lireRequetes("requetes.json"))
        expect(classer(r.requete).length, r.id).toBeGreaterThan(0);
    });
  },
);
