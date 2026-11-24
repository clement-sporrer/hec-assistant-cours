import { RotateCcw, Ban } from "lucide-react";
import type { CoursReferentiel } from "@/domain/etudiant/recommandation";
import { coursSatisfaisant, type Regle } from "@/domain/direction/regles";
import { LIBELLE_TYPE_REGLE } from "@/data/libelles";
import { ECOLE } from "@/data/ecole";

interface Props {
  officielles: Regle[];
  // Règles de la direction de ce programme : une règle sur le même lien remplace l'officielle.
  reglesDuProgramme: Regle[];
  cours: CoursReferentiel[];
  estOccupe: boolean;
  onBasculer: (regle: Regle) => void;
}

const memeLien = (a: Regle, b: Regle) =>
  a.cours === b.cours && a.type === b.type && a.requis === b.requis;

// Préalables publiés par HEC et appliqués d'office à ce programme ; la direction peut en désactiver un.
export function ReglesOfficielles({
  officielles,
  reglesDuProgramme,
  cours,
  estOccupe,
  onBasculer,
}: Props) {
  if (officielles.length === 0) return null;
  const titre = new Map(cours.map((c) => [c.code, c.titre]));
  const nommer = (code: string) => `${code}${titre.has(code) ? ` ${titre.get(code)}` : ""}`;
  return (
    <section className="surface space-y-4 p-5" aria-labelledby="regles-officielles">
      <div>
        <h2 id="regles-officielles" className="font-semibold text-primary">
          Préalables publiés par {ECOLE.nom}, appliqués d'office
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Seuls ceux dont la phrase publiée est sans ambiguïté. Désactiver un préalable le garde ici
          sans l'appliquer.
        </p>
      </div>
      <ul className="divide-y divide-border text-sm">
        {officielles.map((r) => {
          const remplacement = reglesDuProgramme.find((d) => memeLien(d, r));
          const estDesactivee = remplacement !== undefined && !remplacement.est_active;
          return (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span className={estDesactivee ? "text-muted-foreground line-through" : ""}>
                <span className="font-semibold">{nommer(r.cours)}</span> exige{" "}
                {coursSatisfaisant(r).map(nommer).join(" ou ")}{" "}
                <span className="text-muted-foreground">({LIBELLE_TYPE_REGLE[r.type]})</span>
              </span>
              {remplacement && remplacement.est_active ? (
                <span className="text-xs text-muted-foreground">Remplacé par une règle saisie</span>
              ) : (
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={estOccupe}
                  onClick={() => onBasculer(r)}
                >
                  {estDesactivee ? (
                    <>
                      <RotateCcw className="h-4 w-4" aria-hidden /> Rétablir
                    </>
                  ) : (
                    <>
                      <Ban className="h-4 w-4" aria-hidden /> Désactiver
                    </>
                  )}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
