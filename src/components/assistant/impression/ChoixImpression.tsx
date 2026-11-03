import { useState } from "react";
import { Printer } from "lucide-react";
import type { ModeImpression } from "@/components/assistant/impression/ImpressionHoraire";

const MODES: readonly [ModeImpression, string][] = [
  ["horaire", "L'horaire seul"],
  ["avec_fiches", "L'horaire et la description des cours"],
];

// « Imprimer » ouvre le choix sur place : une page, ou la page et une fiche par cours.
export function ChoixImpression({
  estPrepare,
  onImprimer,
}: {
  // Faux tant que les descriptions demandées se chargent.
  estPrepare: boolean;
  onImprimer: (mode: ModeImpression) => void;
}) {
  const [estOuvert, setEstOuvert] = useState(false);
  if (!estOuvert)
    return (
      <button type="button" className="btn-secondary" onClick={() => setEstOuvert(true)}>
        <Printer className="h-4 w-4" /> Imprimer
      </button>
    );
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Choix d'impression">
      {MODES.map(([mode, libelle]) => (
        <button
          key={mode}
          type="button"
          className="btn-secondary"
          disabled={!estPrepare}
          onClick={() => {
            onImprimer(mode);
            setEstOuvert(false);
          }}
        >
          {libelle}
        </button>
      ))}
      <button
        type="button"
        className="text-sm font-semibold text-muted-foreground underline"
        onClick={() => setEstOuvert(false)}
      >
        Annuler
      </button>
    </div>
  );
}
