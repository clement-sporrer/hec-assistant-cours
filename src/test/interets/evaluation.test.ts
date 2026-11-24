import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { classerParInteret, ordreDePertinence } from "@/server/moteur/pertinence/classer";
import {
  construireIndexCours,
  type FicheIndexee,
} from "@/server/moteur/pertinence/lexique/index-cours";
import { mesurer, moyenne } from "@/test/interets/metriques";

// Non-régression de la recherche par intérêt sur de vraies descriptions : bun run evaluer-interets détaille les mesures.
const CHEMIN_DESCRIPTIONS = "data/clean/descriptions-cours.json";
const DOSSIER = "src/test/interets/jeux";

interface Requete {
  id: string;
  requete: string;
  pertinents: string[];
}
const lireRequetes = (fichier: string) =>
  JSON.parse(readFileSync(`${DOSSIER}/${fichier}`, "utf-8")) as Requete[];

// Planchers un peu sous les mesures du jour (rappel@5 / MRR) : une baisse les fait échouer.
const PLANCHERS: Record<string, { rappel5: number; rr: number }> = {
  "requetes.json": { rappel5: 0.62, rr: 0.88 },
  "requetes-validation.json": { rappel5: 0.59, rr: 0.69 },
  "requetes-hors-ia.json": { rappel5: 0.71, rr: 0.93 },
  "requetes-validation-2.json": { rappel5: 0.51, rr: 0.66 },
  "requetes-validation-3.json": { rappel5: 0.74, rr: 0.85 },
};
const FICHIERS = Object.keys(PLANCHERS);
// Les mesures complètes se font déjà dans le test des planchers : ici, un échantillon suffit à prouver la répétabilité.
const REQUETES_PAR_JEU_REPETEES = 4;
// Sur une machine chargée, le calcul sur 1 002 descriptions dépasse les 5 s par défaut.
const DELAI_TEST_MS = 30_000;

describe.skipIf(!existsSync(CHEMIN_DESCRIPTIONS))(
  "recherche par intérêt : jeu d'évaluation",
  () => {
    const index = construireIndexCours(
      JSON.parse(readFileSync(CHEMIN_DESCRIPTIONS, "utf-8")) as Record<string, FicheIndexee>,
    );
    const classer = (texte: string) =>
      ordreDePertinence(classerParInteret(index, texte, { avecExplications: false }));

    it.each(Object.entries(PLANCHERS))(
      "garde ses mesures sur %s",
      (fichier, plancher) => {
        const mesures = lireRequetes(fichier).map((r) =>
          mesurer(classer(r.requete), new Set(r.pertinents)),
        );
        expect(moyenne(mesures.map((m) => m.rappel5))).toBeGreaterThanOrEqual(plancher.rappel5);
        expect(moyenne(mesures.map((m) => m.rr))).toBeGreaterThanOrEqual(plancher.rr);
      },
      DELAI_TEST_MS,
    );

    it("ne cite que des cours qui existent dans les descriptions", () => {
      for (const r of [...FICHIERS.flatMap(lireRequetes)])
        for (const code of r.pertinents)
          expect(index.fiches.has(code), `${r.id} : ${code}`).toBe(true);
    });

    it(
      "donne le même ordre à chaque appel, requête après requête",
      () => {
        for (const r of FICHIERS.flatMap((f) =>
          lireRequetes(f).slice(0, REQUETES_PAR_JEU_REPETEES),
        ))
          expect(classer(r.requete)).toEqual(classer(r.requete));
      },
      DELAI_TEST_MS,
    );

    it(
      "propose au moins un cours pour chaque requête réaliste",
      () => {
        for (const r of FICHIERS.flatMap(lireRequetes))
          expect(classer(r.requete).length, r.id).toBeGreaterThan(0);
      },
      DELAI_TEST_MS,
    );
  },
);
