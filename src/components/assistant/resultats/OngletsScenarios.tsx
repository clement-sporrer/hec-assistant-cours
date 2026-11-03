import type { Scenario } from "@/domain/recommandation";
import { surToucheGroupe, tabIndexItinerant } from "@/lib/navigation-fleches";
import {
  decrireSoirs,
  differenceAvecPremier,
  LETTRES,
  resumerScenario,
} from "@/lib/scenario-affichage";

// Chaque onglet résume ce qui distingue l'horaire : jours de présence, soirs, et cours qui changent par rapport à A.
// Empilés sur mobile, côte à côte ailleurs.
export function OngletsScenarios({
  scenarios,
  selection,
  onSelection,
}: {
  scenarios: Scenario[];
  selection: number;
  onSelection: (i: number) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Horaires"
      onKeyDown={surToucheGroupe}
      className="grid gap-2 sm:grid-cols-3 print:hidden"
    >
      {scenarios.map((scenario, i) => {
        const resume = resumerScenario(scenario);
        const difference = differenceAvecPremier(scenarios, i);
        const estChoisi = i === selection;
        return (
          <button
            key={scenario.rang}
            type="button"
            role="tab"
            id={`onglet-${i}`}
            aria-selected={estChoisi}
            tabIndex={tabIndexItinerant(i, selection)}
            aria-controls="scenario-courant"
            onClick={() => onSelection(i)}
            className={`rounded-lg border px-4 py-3 text-left transition-colors ${
              estChoisi
                ? "border-primary bg-primary text-primary-foreground shadow-[var(--shadow-actif)]"
                : "border-border bg-card hover:border-accent"
            }`}
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="font-semibold">Horaire {LETTRES[i]}</span>
              {i === 0 && (
                <span
                  className={`text-xs ${estChoisi ? "text-primary-foreground/80" : "text-accent-strong"}`}
                >
                  Le plus adapté
                </span>
              )}
            </span>
            <span
              className={`mt-1 block text-sm ${estChoisi ? "text-primary-foreground/80" : "text-muted-foreground"}`}
            >
              {resume.joursCourts} · {decrireSoirs(resume.nombreSoirs)}
            </span>
            {difference && (
              <span
                className={`chiffres mt-0.5 block text-xs ${estChoisi ? "text-primary-foreground/80" : "text-accent-strong"}`}
              >
                {difference}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
