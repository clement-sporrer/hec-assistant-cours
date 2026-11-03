import { LayoutDashboard, RotateCcw } from "lucide-react";
import { NOM_PRODUIT } from "@/data/produit";

export function EnTete({
  sousTitre,
  onRecommencer,
  onAccueil,
}: {
  sousTitre: string;
  onRecommencer?: (() => void) | undefined;
  // Retour au bilan « Où j'en suis », quand le dossier est complet.
  onAccueil?: (() => void) | undefined;
}) {
  return (
    <header className="border-b border-border bg-card print:hidden">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-baseline gap-3">
          <p className="text-xl font-bold tracking-tight text-primary">{NOM_PRODUIT}</p>
          <p className="text-xs text-muted-foreground">{sousTitre}</p>
        </div>
        <div className="flex items-center gap-1">
          {onAccueil && (
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-lg p-2 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-primary"
              onClick={onAccueil}
              aria-label="Où j'en suis"
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">Où j'en suis</span>
            </button>
          )}
          {onRecommencer && (
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-lg p-2 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-primary"
              onClick={onRecommencer}
              aria-label="Recommencer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">Recommencer</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
