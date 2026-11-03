import { Loader2 } from "lucide-react";

// Ce que l'outil fait vraiment pendant l'attente : jamais un « calcul » quand il ne fait que relire le dossier.
export function Attente({ message = "Calcul de vos horaires…" }: { message?: string }) {
  return (
    <div role="status" className="surface flex flex-col items-center gap-4 px-6 py-16 text-center">
      <Loader2 className="h-10 w-10 animate-spin text-accent" aria-hidden />
      <p className="text-lg font-semibold text-primary">{message}</p>
    </div>
  );
}
