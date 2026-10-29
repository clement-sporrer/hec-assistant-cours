import { X } from "lucide-react";
import type { CoursAffiche } from "@/lib/cours-du-programme";
import { estCategorieObligatoire } from "@/data/libelles";

const AUCUN_CHOIX = "";

// Menu déroulant pour ajouter un cours, puis une pastille par cours retenu, retirable d'un clic.
export function ChoixCoursImposes({
  coursProposables,
  imposes,
  maximum,
  onChange,
}: {
  coursProposables: CoursAffiche[];
  imposes: string[];
  maximum: number;
  onChange: (ids: string[]) => void;
}) {
  const parId = new Map(coursProposables.map((c) => [c.id, c]));
  const restants = coursProposables.filter((c) => !imposes.includes(c.id));
  const obligatoires = restants.filter((c) => estCategorieObligatoire(c.categorie));
  const autres = restants.filter((c) => !estCategorieObligatoire(c.categorie));
  const estPlein = imposes.length >= maximum;
  const option = (c: CoursAffiche) => (
    <option key={c.id} value={c.id}>
      {c.code} {c.titre}
    </option>
  );

  return (
    <div className="space-y-3">
      <select
        aria-label="Ajouter un cours à suivre absolument"
        className="field w-full"
        value={AUCUN_CHOIX}
        disabled={estPlein || restants.length === 0}
        onChange={(e) => e.target.value && onChange([...imposes, e.target.value])}
      >
        <option value={AUCUN_CHOIX}>
          {estPlein ? `Maximum atteint (${maximum} cours demandés)` : "Ajouter un cours…"}
        </option>
        {obligatoires.length > 0 && (
          <optgroup label="Obligatoires">{obligatoires.map(option)}</optgroup>
        )}
        {autres.length > 0 && <optgroup label="À option et autres">{autres.map(option)}</optgroup>}
      </select>
      {imposes.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {imposes.map((id) => {
            const cours = parId.get(id);
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => onChange(imposes.filter((x) => x !== id))}
                  aria-label={`Retirer ${cours?.code ?? id}`}
                  className="tuile flex-row! items-center! gap-2! border-accent! bg-accent-soft! px-3! py-1.5!"
                >
                  <span className="text-sm">
                    <span className="chiffres font-semibold text-primary">{cours?.code ?? id}</span>{" "}
                    {cours?.titre}
                  </span>
                  <X className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
