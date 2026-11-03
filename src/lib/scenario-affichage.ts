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

// Ce qui distingue un scénario du premier : cours ajoutés, sinon « autres groupes ». null pour le premier.
export function differenceAvecPremier(scenarios: Scenario[], indice: number): string | null {
  if (indice === 0 || !scenarios[0]) return null;
  const premiers = new Set(scenarios[0].cours.map((c) => c.code));
  const ajoutes = scenarios[indice]!.cours.map((c) => c.code).filter((code) => !premiers.has(code));
  return ajoutes.length > 0 ? `avec ${ajoutes.join(", ")}` : "mêmes cours, autres groupes";
}

const HEURE_MIN_GRILLE = 8;
const HEURE_MAX_GRILLE = 22;
export const PAS_REPERES = 2;

// Plage d'heures à montrer : celle des séances, arrondie aux repères pairs, jamais hors de 8 h à 22 h.
export function plageHoraire(seances: { debut: string; fin: string }[]) {
  if (seances.length === 0) return { debut: HEURE_MIN_GRILLE, fin: HEURE_MAX_GRILLE };
  const heures = (hhmm: string) => Number(hhmm.slice(0, 2)) + Number(hhmm.slice(3, 5)) / 60;
  const premiere = Math.min(...seances.map((s) => heures(s.debut)));
  const derniere = Math.max(...seances.map((s) => heures(s.fin)));
  const debut = Math.max(HEURE_MIN_GRILLE, Math.floor(premiere / PAS_REPERES) * PAS_REPERES);
  const fin = Math.min(HEURE_MAX_GRILLE, Math.ceil(derniere / PAS_REPERES) * PAS_REPERES);
  return { debut, fin: Math.max(fin, debut + PAS_REPERES) };
}

// Une teinte par cours, cyclique sur les variables --cours-1 à --cours-6 de styles.css.
const NOMBRE_TEINTES = 6;
export const teinteCours = (index: number) => `var(--cours-${(index % NOMBRE_TEINTES) + 1})`;
