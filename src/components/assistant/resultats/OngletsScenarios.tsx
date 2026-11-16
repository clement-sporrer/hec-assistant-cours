import type { Scenario } from "@/domain/recommandation";
import { surToucheGroupe, tabIndexItinerant } from "@/lib/navigation-fleches";
import {
  decrireSoirs,
  differenceAvecPremier,
  LETTRES,
  resumerScenario,
} from "@/lib/scenario-affichage";

// Chaque onglet résume ce qui distingue l'horaire : jours de présence, soirs, et cours qui changent par rapport à A.
// Toujours trois colonnes, même sur téléphone (texte réduit) ; le détail « avec 60401 » passe sous la rangée,
// pour l'onglet actif seulement, afin de ne pas pousser le calendrier hors de l'écran.
export function OngletsScenarios({
  scenarios,
  selection,
  onSelection,
}: {
  scenarios: Scenario[];
  selection: number;
  onSelection: (i: number) => void;
}) {
  const differenceActive = differenceAvecPremier(scenarios, selection);
  return (
    <div className="print:hidden">
      <div
        role="tablist"
        aria-label="Horaires"
        onKeyDown={surToucheGroupe}
        className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-card p-1"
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
              className={`min-h-14 rounded-lg px-2.5 py-2 text-left transition-[background,color,transform] duration-150 active:scale-[0.98] sm:px-4 sm:py-3 ${
                estChoisi
                  ? "bg-primary text-primary-foreground shadow-[var(--shadow-actif)]"
                  : "hover:bg-muted"
              }`}
            >
              <span className="flex items-baseline justify-between gap-1 sm:gap-2">
                <span className="text-sm font-semibold sm:text-base">
                  <span className="sm:hidden">{LETTRES[i]}</span>
                  <span className="hidden sm:inline">Horaire {LETTRES[i]}</span>
                </span>
                {i === 0 && (
                  <span
                    className={`text-[0.65rem] sm:text-xs ${estChoisi ? "text-primary-foreground/80" : "text-accent-strong"}`}
                  >
                    <span className="sm:hidden">Mieux</span>
                    <span className="hidden sm:inline">Le plus adapté</span>
                  </span>
                )}
              </span>
              <span
                className={`mt-1 block text-xs sm:text-sm ${estChoisi ? "text-primary-foreground/80" : "text-muted-foreground"}`}
              >
                {resume.joursCourts} · {decrireSoirs(resume.nombreSoirs)}
              </span>
              {difference && (
                <span
                  className={`chiffres mt-0.5 hidden text-xs sm:block ${estChoisi ? "text-primary-foreground/80" : "text-accent-strong"}`}
                >
                  {difference}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {differenceActive && (
        <p className="chiffres mt-1.5 text-xs text-accent-strong sm:hidden">{differenceActive}</p>
      )}
    </div>
  );
}
