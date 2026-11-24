import type { ReactNode } from "react";
import { NOM_PRODUIT } from "@/data/marque/produit";
import { Signe } from "@/components/mise-en-page/Signe";

// La marque, une phrase qui dit ce qu'est l'outil, puis les étapes du parcours quand il y en a.
export function EnTete({ sousTitre, navigation }: { sousTitre: string; navigation?: ReactNode }) {
  return (
    <header className="border-b border-border bg-card print:hidden">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 px-4 sm:px-6">
        <div className="flex items-baseline gap-3 py-3">
          <p className="titre flex items-center gap-2 text-xl text-primary">
            <Signe className="h-5 w-5 self-center" />
            {NOM_PRODUIT}
          </p>
          <p className="hidden text-xs text-muted-foreground lg:block">{sousTitre}</p>
        </div>
        {navigation}
      </div>
    </header>
  );
}
