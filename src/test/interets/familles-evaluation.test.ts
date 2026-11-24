import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FAMILLES_INTERETS } from "@/data/interets/familles-interets";
import {
  COURS_PAR_FAMILLE_MIN,
  coursDeLaFamille,
  famillesDisponibles,
} from "@/server/moteur/pertinence/familles";
import {
  construireIndexCours,
  type FicheIndexee,
} from "@/server/moteur/pertinence/lexique/index-cours";
import { codesParProgramme } from "@/test/interets/codes-programmes";
import { moyenne } from "@/test/interets/metriques";

// Qualité des familles sur les vraies descriptions. bun run evaluer-familles détaille les mesures et les tops à relire.
const CHEMIN_DESCRIPTIONS = "data/clean/descriptions-cours.json";
const CHEMIN_JUGEMENTS = "src/test/interets/jeux/familles-attendues.json";
const DELAI_TEST_MS = 60_000;
// Planchers sous les mesures du jour : précision@10 relue à la main 0,96 ; cours écrits à part retrouvés dans le top 30 : 0,76.
const PRECISION_10_MOYENNE_MIN = 0.9;
const PRECISION_10_PAR_FAMILLE_MIN = 0.6;
const ATTENDUS_TOP_30_MOYENNE_MIN = 0.7;
// Équilibre : une famille compte de 8 à 90 cours du corpus (1 002 cours décrits), ni un sujet isolé ni un domaine entier.
const TAILLE_FAMILLE_MIN = 8;
const TAILLE_FAMILLE_MAX = 90;
// D.E.S.S. dont les cours ne ressortent dans aucune famille (programme transversal, 6 cours).
const SANS_FAMILLE_CONNUS = ["dess-gestion-secteurs-prive-et-public"];
const TAILLE_TOP = 10;
const TAILLE_TOP_LARGE = 30;

interface Jugement {
  attendus: string[];
  acceptes: string[];
  faux: string[];
}

describe.skipIf(!existsSync(CHEMIN_DESCRIPTIONS))("familles d'intérêts : jeu d'évaluation", () => {
  const index = construireIndexCours(
    JSON.parse(readFileSync(CHEMIN_DESCRIPTIONS, "utf-8")) as Record<string, FicheIndexee>,
  );
  const jugements = JSON.parse(readFileSync(CHEMIN_JUGEMENTS, "utf-8")) as Record<string, Jugement>;
  const classement = (id: string) =>
    [
      ...coursDeLaFamille(
        index,
        FAMILLES_INTERETS.find((f) => f.id === id)!,
        { avecExplications: false },
      ),
    ]
      .sort((a, b) => b[1].score - a[1].score || a[0].localeCompare(b[0]))
      .map(([code]) => code);

  it("juge chaque famille", () => {
    expect(Object.keys(jugements).sort()).toEqual(FAMILLES_INTERETS.map((f) => f.id).sort());
  });

  it("garde une précision@10 relue à la main élevée, famille par famille", () => {
    const precisions = FAMILLES_INTERETS.map((f) => {
      const pertinents = new Set([...jugements[f.id]!.attendus, ...jugements[f.id]!.acceptes]);
      const precision =
        classement(f.id)
          .slice(0, TAILLE_TOP)
          .filter((c) => pertinents.has(c)).length / TAILLE_TOP;
      expect(precision, f.id).toBeGreaterThanOrEqual(PRECISION_10_PAR_FAMILLE_MIN);
      return precision;
    });
    expect(moyenne(precisions)).toBeGreaterThanOrEqual(PRECISION_10_MOYENNE_MIN);
  });

  it("retrouve dans le top 30 la plupart des cours attendus, écrits indépendamment des requêtes", () => {
    const parts = FAMILLES_INTERETS.map(
      (f) =>
        classement(f.id)
          .slice(0, TAILLE_TOP_LARGE)
          .filter((c) => jugements[f.id]!.attendus.includes(c)).length /
        jugements[f.id]!.attendus.length,
    );
    expect(moyenne(parts)).toBeGreaterThanOrEqual(ATTENDUS_TOP_30_MOYENNE_MIN);
  });

  it("garde chaque famille ni trop étroite ni trop large", () => {
    for (const f of FAMILLES_INTERETS) {
      const taille = classement(f.id).length;
      expect(taille, f.id).toBeGreaterThanOrEqual(TAILLE_FAMILLE_MIN);
      expect(taille, f.id).toBeLessThanOrEqual(TAILLE_FAMILLE_MAX);
    }
  });

  it("ne cite que des cours décrits", () => {
    for (const [id, j] of Object.entries(jugements))
      for (const code of [...j.attendus, ...j.acceptes, ...j.faux])
        expect(index.fiches.has(code), `${id} : ${code}`).toBe(true);
  });
});

const programmes = existsSync("data/clean/programmes/index.json")
  ? codesParProgramme()
  : new Map<string, string[]>();

describe.skipIf(programmes.size === 0 || !existsSync(CHEMIN_DESCRIPTIONS))(
  "familles d'intérêts : tous les programmes",
  () => {
    const index = construireIndexCours(
      JSON.parse(readFileSync(CHEMIN_DESCRIPTIONS, "utf-8")) as Record<string, FicheIndexee>,
    );

    it(
      "ne propose jamais une famille sans assez de cours, et la même liste à chaque appel",
      () => {
        const proposees = new Set<string>();
        for (const [id, codes] of programmes) {
          const familles = famillesDisponibles(index, codes);
          expect(familles, id).toEqual(famillesDisponibles(index, codes));
          for (const f of familles) {
            expect(f.nombre_cours, `${id} / ${f.id}`).toBeGreaterThanOrEqual(COURS_PAR_FAMILLE_MIN);
            proposees.add(f.id);
          }
        }
        // Aucune famille morte : chacune est proposée dans au moins un programme.
        expect([...proposees].sort()).toEqual(FAMILLES_INTERETS.map((f) => f.id).sort());
      },
      DELAI_TEST_MS,
    );

    it(
      "propose au moins une famille à chaque maîtrise et à chaque D.E.S.S. sauf l'exception connue",
      () => {
        const sans = [...programmes]
          .filter(([id]) => id.startsWith("maitrise-") || id.startsWith("dess-"))
          .filter(([, codes]) => famillesDisponibles(index, codes).length === 0)
          .map(([id]) => id);
        expect(sans).toEqual(SANS_FAMILLE_CONNUS);
      },
      DELAI_TEST_MS,
    );
  },
);
