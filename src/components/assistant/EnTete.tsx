import type { ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { NOM_PRODUIT } from "@/data/produit";
import { Signe } from "@/components/mise-en-page/Signe";

// La marque, une phrase qui dit ce qu'est l'outil, puis la navigation de l'écran quand il y en a une.
export function EnTete({
  sousTitre,
  navigation,
  onRecommencer,
}: {
  sousTitre: string;
  navigation?: ReactNode;
  onRecommencer?: (() => void) | undefined;
}) {
  return (
    <header className="border-b border-border bg-card print:hidden">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 px-4 sm:px-6">
        <div className="flex items-baseline gap-3 py-3">
          <p className="titre flex items-center gap-2 text-2xl text-primary">
            <Signe className="h-6 w-6 self-center" />
            {NOM_PRODUIT}
          </p>
          <p className="hidden text-xs text-muted-foreground lg:block">{sousTitre}</p>
        </div>
        {(navigation || onRecommencer) && (
          <div className="order-last flex w-full min-w-0 items-center justify-between gap-2 md:order-none md:w-auto">
            {navigation}
            {onRecommencer && (
              <button
                type="button"
                className="shrink-0 rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-primary"
                onClick={onRecommencer}
                aria-label="Recommencer depuis le début"
                title="Recommencer depuis le début"
              >
                <RotateCcw className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
