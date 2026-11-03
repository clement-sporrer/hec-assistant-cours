import type { Scenario } from "@/domain/recommandation";
import {
  decrireSoirs,
  differenceAvecPremier,
  LETTRES,
  resumerScenario,
} from "@/lib/scenario-affichage";

// Chaque onglet résume ce qui distingue le scénario : jours de présence, soirs, et cours qui changent par rapport à A.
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
    <div role="tablist" aria-label="Scénarios" className="grid grid-cols-3 gap-2">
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
            aria-controls="scenario-courant"
            onClick={() => onSelection(i)}
            className={`rounded-xl border px-3 py-2.5 text-left transition-colors sm:px-4 sm:py-3 ${
              estChoisi
                ? "border-primary bg-primary text-primary-foreground shadow-[var(--shadow-actif)]"
                : "border-border bg-card hover:border-accent"
            }`}
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="font-semibold">
                <span className="hidden sm:inline">Scénario </span>
                {LETTRES[i]}
              </span>
              {i === 0 && (
                <span
                  className={`hidden text-xs md:inline ${estChoisi ? "text-primary-foreground/80" : "text-accent-strong"}`}
                >
                  Le plus adapté
                </span>
              )}
            </span>
            <span
              className={`mt-1 block text-xs sm:text-sm ${estChoisi ? "text-primary-foreground/80" : "text-muted-foreground"}`}
            >
              {resume.joursCourts}
              <span className="hidden sm:inline"> · {decrireSoirs(resume.nombreSoirs)}</span>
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
