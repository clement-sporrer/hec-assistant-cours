import { RotateCcw, X } from "lucide-react";
import {
  NOMBRE_COURS_MAX,
  NOMBRE_COURS_MIN,
  type Preferences,
} from "@/domain/etudiant/preferences";
import type { CoursReferentiel } from "@/domain/etudiant/recommandation";
import { Compteur } from "@/components/assistant/champs/Compteur";

interface Props {
  preferences: Preferences;
  cours: CoursReferentiel[];
  estOccupe: boolean;
  onChanger: (preferences: Preferences) => void;
}

function Pastilles({
  titre,
  ids,
  cours,
  libelleAction,
  estOccupe,
  onRetirer,
}: {
  titre: string;
  ids: string[];
  cours: CoursReferentiel[];
  libelleAction: string;
  estOccupe: boolean;
  onRetirer: (id: string) => void;
}) {
  if (ids.length === 0) return null;
  const code = (id: string) => cours.find((c) => c.id === id)?.code ?? id;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted-foreground">{titre}</span>
      {ids.map((id) => (
        <button
          key={id}
          type="button"
          disabled={estOccupe}
          onClick={() => onRetirer(id)}
          aria-label={`${libelleAction} ${code(id)}`}
          className="chiffres inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 font-semibold transition-transform duration-100 hover:bg-muted active:scale-[0.97]"
        >
          {code(id)} <X className="h-3 w-3 text-muted-foreground" aria-hidden />
        </button>
      ))}
    </div>
  );
}

// Change la demande sans repasser par le formulaire : nombre de cours, cours gardés, cours écartés.
export function ReglagesRapides({ preferences, cours, estOccupe, onChanger }: Props) {
  const { nombre_cours, cours_imposes, cours_exclus } = preferences;
  const changerNombre = (valeur: number) =>
    onChanger({
      ...preferences,
      nombre_cours: { ...nombre_cours, valeur },
      // Jamais plus de cours gardés ou d'obligatoires exigés que de cours demandés.
      cours_imposes: cours_imposes.slice(0, valeur),
      nombre_obligatoires:
        preferences.nombre_obligatoires === null
          ? null
          : Math.min(preferences.nombre_obligatoires, valeur),
    });

  return (
    <section
      aria-label="Ajuster sans tout recommencer"
      className="flex flex-wrap items-center gap-x-6 gap-y-3 print:hidden"
    >
      <div className="flex items-center gap-3 text-sm">
        <span className="text-muted-foreground">Cours</span>
        <Compteur
          label="Nombre de cours"
          valeur={nombre_cours.valeur}
          min={NOMBRE_COURS_MIN}
          max={NOMBRE_COURS_MAX}
          onChange={changerNombre}
        />
      </div>
      <Pastilles
        titre="Gardés :"
        ids={cours_imposes}
        cours={cours}
        libelleAction="Ne plus garder"
        estOccupe={estOccupe}
        onRetirer={(id) =>
          onChanger({ ...preferences, cours_imposes: cours_imposes.filter((x) => x !== id) })
        }
      />
      <Pastilles
        titre="Écartés :"
        ids={cours_exclus}
        cours={cours}
        libelleAction="Remettre"
        estOccupe={estOccupe}
        onRetirer={(id) =>
          onChanger({ ...preferences, cours_exclus: cours_exclus.filter((x) => x !== id) })
        }
      />
      {cours_exclus.length > 1 && (
        <button
          type="button"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
          disabled={estOccupe}
          onClick={() => onChanger({ ...preferences, cours_exclus: [] })}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Tout remettre
        </button>
      )}
    </section>
  );
}
