import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useTirerPourFermer } from "@/hooks/interface/use-tirer-pour-fermer";

// Une feuille : ce qui s'ouvre par-dessus l'écran sans le quitter (la fiche d'un cours, une question).
// Au téléphone, elle monte du bas et se tire vers le bas pour se fermer ; sur grand écran, une fenêtre au centre.
// Fenêtre native : Échap ferme, le focus est retenu puis rendu à l'élément qui l'a ouverte.
export function Feuille({
  estOuverte,
  onFermer,
  titre,
  idTitre,
  libelleFermer,
  children,
}: {
  estOuverte: boolean;
  onFermer: () => void;
  titre: ReactNode;
  idTitre: string;
  libelleFermer: string;
  children: ReactNode;
}) {
  const fenetre = useRef<HTMLDialogElement>(null);
  const tirer = useTirerPourFermer(fenetre, onFermer);

  useEffect(() => {
    const dialogue = fenetre.current;
    if (!dialogue) return;
    if (estOuverte && !dialogue.open) dialogue.showModal();
    if (!estOuverte && dialogue.open) dialogue.close();
  }, [estOuverte]);

  return (
    <dialog
      ref={fenetre}
      onClose={onFermer}
      onClick={(e) => e.target === e.currentTarget && onFermer()}
      aria-labelledby={idTitre}
      className="feuille mx-0 mb-0 mt-auto max-h-[88dvh] w-full max-w-none flex-col rounded-t-2xl border border-border bg-card p-0 text-foreground backdrop:bg-primary/40 open:flex sm:m-auto sm:max-h-[min(44rem,88dvh)] sm:w-[min(36rem,calc(100vw-2rem))] sm:rounded-xl"
    >
      <header className="shrink-0 touch-none px-5 pb-3 pt-2.5 sm:px-6 sm:pt-5" {...tirer}>
        <span
          aria-hidden
          className="mx-auto mb-2.5 block h-1 w-10 rounded-full bg-border sm:hidden"
        />
        <div className="flex items-start justify-between gap-4">
          <h2 id={idTitre} className="text-lg font-bold leading-snug text-primary">
            {titre}
          </h2>
          <button
            type="button"
            onClick={onFermer}
            aria-label={libelleFermer}
            className="-mr-2 -mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-primary active:scale-[0.94]"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-6">
        {children}
      </div>
    </dialog>
  );
}
