import type { KeyboardEvent } from "react";

// Groupes de choix (radio) et onglets : un seul arrêt Tab par groupe, les flèches passent d'une option à l'autre
// et la sélectionnent, comme le prévoient les pratiques ARIA.
const SELECTEUR_OPTIONS = '[role="radio"], [role="tab"]';
const PRECEDENT = new Set(["ArrowLeft", "ArrowUp"]);
const SUIVANT = new Set(["ArrowRight", "ArrowDown"]);

export function indexApresTouche(cle: string, index: number, total: number): number | null {
  if (total === 0) return null;
  if (PRECEDENT.has(cle)) return (index - 1 + total) % total;
  if (SUIVANT.has(cle)) return (index + 1) % total;
  if (cle === "Home") return 0;
  if (cle === "End") return total - 1;
  return null;
}

// L'option choisie reçoit le focus au Tab ; sans choix, la première.
export const tabIndexItinerant = (index: number, indexChoisi: number) =>
  index === Math.max(indexChoisi, 0) ? 0 : -1;

export function surToucheGroupe(evenement: KeyboardEvent<HTMLElement>) {
  const options = [...evenement.currentTarget.querySelectorAll<HTMLElement>(SELECTEUR_OPTIONS)];
  const index = options.indexOf(document.activeElement as HTMLElement);
  if (index < 0) return;
  const indexCible = indexApresTouche(evenement.key, index, options.length);
  const cible = indexCible === null ? undefined : options[indexCible];
  if (!cible) return;
  evenement.preventDefault();
  cible.focus();
  cible.click();
}
