import { SearchX } from "lucide-react";
import type { Ajustement, Blocage } from "@/domain/etudiant/recommandation";
import { ListeBlocages } from "@/components/assistant/resultats/echec/ListeBlocages";

interface Props {
  blocages: Blocage[];
  ajustements: Ajustement[];
  estOccupe: boolean;
  onAjuster: (a: Ajustement) => void;
  onModifier: () => void;
}

// Dit pourquoi rien ne passe, cours par cours, puis propose seulement des changements qui donnent un résultat.
export function AucuneSolution({ blocages, ajustements, estOccupe, onAjuster, onModifier }: Props) {
  return (
    <section className="surface space-y-5 p-6 sm:p-8">
      <div className="flex items-start gap-3">
        <SearchX className="mt-0.5 h-6 w-6 shrink-0 text-warning-foreground" aria-hidden />
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-primary">
            Aucun horaire ne respecte toutes vos réponses
          </h2>
          <ListeBlocages blocages={blocages} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2 border-t border-border pt-5">
        {ajustements.map((a) => (
          <button
            key={a.libelle}
            type="button"
            className="btn-primary"
            disabled={estOccupe}
            onClick={() => onAjuster(a)}
          >
            {a.libelle}
          </button>
        ))}
        <button type="button" className="btn-secondary" onClick={onModifier}>
          Modifier mes réponses
        </button>
      </div>
    </section>
  );
}
