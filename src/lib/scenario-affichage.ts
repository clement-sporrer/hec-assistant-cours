import type { Scenario } from "@/domain/recommandation";
import { JOURS_OUVRES } from "@/data/creneaux";
import { estCategorieObligatoire } from "@/data/libelles";

// Mise en forme d'un scénario pour l'affichage : aucune décision ici, seulement des comptes lisibles.
const DEBUT_SOIR = "18:00";

export interface ResumeScenario {
  joursCourts: string;
  nombreJours: number;
  nombreSoirs: number;
  nombreObligatoires: number;
}

export function resumerScenario(scenario: Scenario): ResumeScenario {
  const seances = scenario.cours.flatMap((c) => c.seances);
  const jours = [...new Set(seances.map((s) => s.jour_iso))].sort();
  return {
    joursCourts: jours
      .map((j) => JOURS_OUVRES.find((x) => x.iso === j)?.court ?? String(j))
      .join(" · "),
    nombreJours: jours.length,
    nombreSoirs: seances.filter((s) => s.debut >= DEBUT_SOIR).length,
    nombreObligatoires: scenario.cours.filter((c) => estCategorieObligatoire(c.categorie)).length,
  };
}

export const pluriel = (n: number, singulier: string, plurielForme = `${singulier}s`) =>
  `${n} ${n > 1 ? plurielForme : singulier}`;

export const decrireSoirs = (n: number) => (n === 0 ? "aucun soir" : pluriel(n, "soir"));

export const LETTRES = ["A", "B", "C"];

// Une teinte par cours, cyclique sur les variables --cours-1 à --cours-6 de styles.css.
const NOMBRE_TEINTES = 6;
export const teinteCours = (index: number) => `var(--cours-${(index % NOMBRE_TEINTES) + 1})`;
