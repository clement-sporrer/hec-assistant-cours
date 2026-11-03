import { Trash2 } from "lucide-react";
import type { CoursReferentiel } from "@/domain/recommandation";
import { coursSatisfaisant, type Regle } from "@/domain/regles";
import { LIBELLE_CONDITION_REGLE, LIBELLE_TYPE_REGLE } from "@/data/libelles";

const COLONNES = ["Cours", "Exige", "Type", "S'applique à", "Note", "Active", ""];

interface Props {
  regles: Regle[];
  cours: CoursReferentiel[];
  estOccupe: boolean;
  onBasculer: (id: string) => void;
  onSupprimer: (id: string) => void;
}

export function TableRegles({ regles, cours, estOccupe, onBasculer, onSupprimer }: Props) {
  const titre = new Map(cours.map((c) => [c.code, c.titre]));
  if (regles.length === 0)
    return (
      <p className="surface p-5 text-sm text-muted-foreground">
        Aucune règle : le moteur applique seulement le catalogue.
      </p>
    );
  return (
    <div className="surface overflow-x-auto">
      <table className="w-full min-w-[820px] text-left text-sm">
        <caption className="sr-only">Règles du programme</caption>
        <thead>
          <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
            {COLONNES.map((c) => (
              <th key={c} scope="col" className="px-4 py-3 font-semibold">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {regles.map((r) => (
            <tr
              key={r.id}
              className={`border-b border-border last:border-0 ${r.est_active ? "" : "opacity-50"}`}
            >
              <td className="px-4 py-3">
                <span className="chiffres font-semibold text-primary">{r.cours}</span>{" "}
                {titre.get(r.cours)}
              </td>
              <td className="px-4 py-3">
                {coursSatisfaisant(r).map((code, i) => (
                  <span key={code} className="block">
                    {i > 0 && <span className="text-muted-foreground">ou </span>}
                    <span className="chiffres font-semibold text-primary">{code}</span>{" "}
                    {titre.get(code)}
                  </span>
                ))}
              </td>
              <td className="px-4 py-3">{LIBELLE_TYPE_REGLE[r.type]}</td>
              <td className="px-4 py-3">{LIBELLE_CONDITION_REGLE[r.condition]}</td>
              <td className="px-4 py-3 text-muted-foreground">{r.note}</td>
              <td className="px-4 py-3">
                <input
                  type="checkbox"
                  aria-label={`Activer la règle ${r.cours} exige ${r.requis}`}
                  checked={r.est_active}
                  disabled={estOccupe}
                  onChange={() => onBasculer(r.id)}
                />
              </td>
              <td className="px-4 py-3">
                <button
                  type="button"
                  aria-label={`Supprimer la règle ${r.cours} exige ${r.requis}`}
                  className="rounded p-2 text-muted-foreground hover:text-destructive"
                  disabled={estOccupe}
                  onClick={() => onSupprimer(r.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
