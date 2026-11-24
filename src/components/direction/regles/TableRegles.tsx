import { BoutonConfirme } from "@/components/direction/BoutonConfirme";
import { CodeCours, CoursExiges } from "@/components/direction/regles/CodesRegle";
import { FicheRegle } from "@/components/direction/regles/FicheRegle";
import type { CoursReferentiel } from "@/domain/etudiant/recommandation";
import type { Regle } from "@/domain/direction/regles";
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
  const titres = new Map(cours.map((c) => [c.code, c.titre]));
  if (regles.length === 0)
    return (
      <p className="surface p-5 text-sm text-muted-foreground">
        Aucune règle : le moteur applique seulement le catalogue.
      </p>
    );
  return (
    <div className="surface">
      <ul className="divide-y divide-border px-4 sm:hidden">
        {regles.map((r) => (
          <FicheRegle
            key={r.id}
            regle={r}
            titres={titres}
            estOccupe={estOccupe}
            onBasculer={onBasculer}
            onSupprimer={onSupprimer}
          />
        ))}
      </ul>
      <div className="hidden overflow-x-auto sm:block">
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
                  <CodeCours code={r.cours} titres={titres} />
                </td>
                <td className="px-4 py-3">
                  <CoursExiges regle={r} titres={titres} />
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
                  <BoutonConfirme
                    libelle={`Supprimer la règle ${r.cours} exige ${r.requis}`}
                    confirmation="Supprimer"
                    estOccupe={estOccupe}
                    onConfirmer={() => onSupprimer(r.id)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
