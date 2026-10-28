import { Loader2 } from "lucide-react";

export function Attente() {
  return (
    <div role="status" className="surface flex flex-col items-center gap-4 px-6 py-16 text-center">
      <Loader2 className="h-10 w-10 animate-spin text-accent" aria-hidden />
      <p className="text-lg font-semibold text-primary">Calcul de vos scénarios…</p>
    </div>
  );
}
