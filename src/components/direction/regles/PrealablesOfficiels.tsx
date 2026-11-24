import { Check, Plus } from "lucide-react";
import type { PrealableOfficiel } from "@/domain/horaires";
import { PORTEE_IA, type Regle, type RegleSaisie } from "@/domain/direction/regles";
import type { TypeRegle } from "@/domain/direction/regles";
import { ECOLE } from "@/data/marque/ecole";

const NOTE_MAX = 300;
const NATURE: Record<TypeRegle, string> = {
  prealable: "réussi avant",
  concomitant: "avant ou la même session",
};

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
  programme: PORTEE_IA,
  type: proposee.type,
  cours: proposee.cours,
  requis: proposee.requis,
  alternatives: proposee.alternatives,
  condition: "toujours",
  note: `Fiche officielle (${ECOLE.source}, lue le ${ECOLE.date_releve}) : ${prealable.texte}`.slice(
    0,
    NOTE_MAX,
  ),
});

function Prealable({
  prealable,
  regles,
  estOccupe,
  onAjouter,
}: { prealable: PrealableOfficiel } & Omit<Props, "prealables">) {
  return (
    <li className="space-y-2 py-3">
      <p>
        <span className="chiffres font-semibold text-primary">{prealable.cours}</span>{" "}
        <span className="text-muted-foreground">« {prealable.texte} »</span>
      </p>
      {prealable.regles.map((r) => (
        <div key={r.requis} className="flex flex-wrap items-center gap-3">
          <span>
            exige <span className="chiffres">{[r.requis, ...r.alternatives].join(" ou ")}</span>{" "}
            <span className="text-muted-foreground">{NATURE[r.type]}</span>
          </span>
          {estSaisie(r, regles) ? (
            <span className="inline-flex items-center gap-1 text-accent">
              <Check className="h-4 w-4" aria-hidden /> Déjà saisie
            </span>
          ) : (
            <button
              type="button"
              className="btn-secondary"
              disabled={estOccupe}
              onClick={() => void onAjouter(versSaisie(r, prealable))}
            >
              <Plus className="h-4 w-4" aria-hidden /> Ajouter cette règle
            </button>
          )}
        </div>
      ))}
      {prealable.raison && (
        <p className="text-xs text-warning-foreground">Non converti : {prealable.raison}.</p>
      )}
    </li>
  );
}

// Préalables publiés par HEC : la direction relit et ajoute ceux qui restent ; ceux déjà saisis sont repliés.
export function PrealablesOfficiels({ prealables, regles, estOccupe, onAjouter }: Props) {
  if (prealables.length === 0) return null;
  // Traité : au moins une règle convertie, et toutes déjà saisies. Une phrase non convertie reste à lire.
  const estTraite = (p: PrealableOfficiel) =>
    p.regles.length > 0 && p.regles.every((r) => estSaisie(r, regles));
  const aTraiter = prealables.filter((p) => !estTraite(p));
  const traites = prealables.filter(estTraite);
  const commun = { regles, estOccupe, onAjouter };
  return (
    <section className="surface space-y-4 p-5" aria-labelledby="prealables-officiels">
      <div>
        <h2 id="prealables-officiels" className="font-semibold text-primary">
          Préalables publiés par {ECOLE.nom}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Relevés sur les pages officielles des programmes le {ECOLE.date_releve}. Ils ne
          s'appliquent qu'une fois ajoutés ici.
        </p>
      </div>
      {aTraiter.length === 0 ? (
        <p className="text-sm text-accent">Tous les préalables publiés sont saisis.</p>
      ) : (
        <ul className="divide-y divide-border text-sm">
          {aTraiter.map((p) => (
            <Prealable key={p.cours} prealable={p} {...commun} />
          ))}
        </ul>
      )}
      {traites.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground">
            {traites.length} déjà saisis
          </summary>
          <ul className="divide-y divide-border">
            {traites.map((p) => (
              <Prealable key={p.cours} prealable={p} {...commun} />
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
