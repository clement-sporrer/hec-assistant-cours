import { useState } from "react";
import { Check, Copy } from "lucide-react";
import type { Scenario, SessionResolue } from "@/domain/recommandation";
import { scenarioEnTexte } from "@/lib/scenario-texte";
import { ChoixImpression } from "@/components/assistant/impression/ChoixImpression";
import type { ModeImpression } from "@/components/assistant/impression/ImpressionHoraire";

const DUREE_CONFIRMATION_MS = 2000;

type EtatCopie = "attente" | "copie" | "echec";

// Emporter le scénario hors de l'outil : liste à coller dans HEC en ligne, ou version imprimée.
export function ExportScenario({
  scenario,
  lettre,
  session,
  estImpressionPrete,
  onImprimer,
}: {
  scenario: Scenario;
  lettre: string;
  session: SessionResolue;
  estImpressionPrete: boolean;
  onImprimer: (mode: ModeImpression) => void;
}) {
  const [etat, setEtat] = useState<EtatCopie>("attente");

  const texte = scenarioEnTexte(scenario, lettre, session);

  async function copier() {
    try {
      await navigator.clipboard.writeText(texte);
      setEtat("copie");
      setTimeout(() => setEtat("attente"), DUREE_CONFIRMATION_MS);
    } catch {
      // Presse-papiers refusé (permission, contexte non sécurisé) : la liste s'affiche pour une copie manuelle.
      setEtat("echec");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <button type="button" className="btn-secondary" onClick={() => void copier()}>
        {etat === "copie" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        {etat === "copie" ? "Liste copiée" : "Copier la liste des cours"}
      </button>
      <ChoixImpression estPrepare={estImpressionPrete} onImprimer={onImprimer} />
      {etat === "echec" && (
        <label className="block w-full space-y-1 text-sm text-warning-foreground">
          <span role="alert">Copie refusée par le navigateur : copiez la liste ci-dessous.</span>
          <textarea
            readOnly
            value={texte}
            rows={texte.split("\n").length}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-md border border-border bg-background p-2 font-mono text-xs text-foreground"
          />
        </label>
      )}
    </div>
  );
}
