import { Check, Plus } from "lucide-react";
import type { PrealableOfficiel } from "@/domain/horaires";
import type { Regle, RegleSaisie } from "@/domain/regles";
import { LIBELLE_TYPE_REGLE } from "@/data/libelles";

const NOTE_MAX = 300;
const DATE_LECTURE = "2 nov. 2026";

interface Props {
  prealables: PrealableOfficiel[];
  regles: Regle[];
  estOccupe: boolean;
  onAjouter: (regle: RegleSaisie) => Promise<boolean>;
}

type Proposee = PrealableOfficiel["regles"][number];

const memesCodes = (a: string[], b: string[]) =>
  a.length === b.length && [...a].sort().join() === [...b].sort().join();

const estSaisie = (proposee: Proposee, regles: Regle[]) =>
  regles.some(
    (r) =>
      r.type === proposee.type &&
      r.cours === proposee.cours &&
      memesCodes([r.requis, ...r.alternatives], [proposee.requis, ...proposee.alternatives]),
  );

const versSaisie = (proposee: Proposee, prealable: PrealableOfficiel): RegleSaisie => ({
  type: proposee.type,
  cours: proposee.cours,
  requis: proposee.requis,
  alternatives: proposee.alternatives,
  condition: "toujours",
  note: `Fiche officielle (hec.ca, lue le ${DATE_LECTURE}) : ${prealable.texte}`.slice(0, NOTE_MAX),
});

// Préalables publiés par HEC : la direction les relit et les ajoute un par un ; rien n'est appliqué d'office.
export function PrealablesOfficiels({ prealables, regles, estOccupe, onAjouter }: Props) {
  if (prealables.length === 0) return null;
  return (
    <section className="surface space-y-4 p-5" aria-labelledby="prealables-officiels">
      <div>
        <h2 id="prealables-officiels" className="font-semibold text-primary">
          Préalables publiés par HEC
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Relevés sur les pages officielles des programmes le {DATE_LECTURE}. Ils ne s'appliquent
          qu'une fois ajoutés ici.
        </p>
      </div>
      <ul className="divide-y divide-border text-sm">
        {prealables.map((p) => (
          <li key={p.cours} className="space-y-2 py-3">
            <p>
              <span className="font-mono font-medium text-primary">{p.cours}</span>{" "}
              <span className="text-muted-foreground">« {p.texte} »</span>
            </p>
            {p.regles.map((r) => (
              <div key={r.requis} className="flex flex-wrap items-center gap-3">
                <span>
                  exige{" "}
                  <span className="font-mono">{[r.requis, ...r.alternatives].join(" ou ")}</span>{" "}
                  <span className="text-muted-foreground">({LIBELLE_TYPE_REGLE[r.type]})</span>
                </span>
                {estSaisie(r, regles) ? (
                  <span className="inline-flex items-center gap-1 text-accent-strong">
                    <Check className="h-4 w-4" aria-hidden /> Déjà saisie
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={estOccupe}
                    onClick={() => void onAjouter(versSaisie(r, p))}
                  >
                    <Plus className="h-4 w-4" aria-hidden /> Ajouter cette règle
                  </button>
                )}
              </div>
            ))}
            {p.raison && (
              <p className="text-xs text-warning-foreground">Non converti : {p.raison}.</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
