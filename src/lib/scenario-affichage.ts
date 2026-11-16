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

// Plage d'heures à montrer : toujours la journée entière, de 8 h à 22 h, pour qu'on voie d'un coup d'œil
// quand la journée commence et finit. Une séance hors de cette plage l'élargit, arrondie aux repères pairs.
export function plageHoraire(seances: { debut: string; fin: string }[]) {
  const heures = (hhmm: string) => Number(hhmm.slice(0, 2)) + Number(hhmm.slice(3, 5)) / 60;
  const premiere = Math.min(HEURE_MIN_GRILLE, ...seances.map((s) => heures(s.debut)));
  const derniere = Math.max(HEURE_MAX_GRILLE, ...seances.map((s) => heures(s.fin)));
  return {
    debut: Math.floor(premiere / PAS_REPERES) * PAS_REPERES,
    fin: Math.ceil(derniere / PAS_REPERES) * PAS_REPERES,
  };
}

// Plage du calendrier à l'écran : cadrée sur les cours, pour qu'ils occupent la semaine au lieu de flotter
// dans une journée vide. Arrondie aux repères pairs, jamais moins de DUREE_MIN_CADREE heures ; sans séance,
// la journée de cours habituelle.
const DUREE_MIN_CADREE = 6;
export function plageCadree(seances: { debut: string; fin: string }[]) {
  if (seances.length === 0) return { debut: HEURE_MIN_GRILLE, fin: HEURE_MAX_GRILLE };
  const heures = (hhmm: string) => Number(hhmm.slice(0, 2)) + Number(hhmm.slice(3, 5)) / 60;
  const debut =
    Math.floor(Math.min(...seances.map((s) => heures(s.debut))) / PAS_REPERES) * PAS_REPERES;
  const fin = Math.ceil(Math.max(...seances.map((s) => heures(s.fin))) / PAS_REPERES) * PAS_REPERES;
  const manque = Math.max(0, DUREE_MIN_CADREE - (fin - debut));
  // Le manque s'ajoute après la dernière séance, puis avant la première si la journée est déjà pleine.
  const finElargie = Math.min(HEURE_MAX_GRILLE, fin + manque);
  return {
    debut: debut - Math.max(0, manque - (finElargie - fin)),
    fin: Math.max(fin, finElargie),
  };
}

// Une teinte par cours, cyclique sur les variables --cours-1 à --cours-6 de styles.css.
const NOMBRE_TEINTES = 6;
export const teinteCours = (index: number) => `var(--cours-${(index % NOMBRE_TEINTES) + 1})`;
