import { MENTION_SOURCE } from "@/data/marque/produit";

// Dit d'où viennent les données sans s'en réclamer (spec du 3 nov. 2026, décision D2).
export function PiedDePage() {
  return (
    <footer className="mx-auto max-w-7xl px-4 pb-8 pt-4 text-xs text-muted-foreground sm:px-6 print:hidden">
      {MENTION_SOURCE}
    </footer>
  );
}
