import { Ban, CalendarClock, Clock, Pin } from "lucide-react";
import type { CoursPropose } from "@/domain/recommandation";
import { estCategorieObligatoire, jourLabel, LIBELLE_LANGUE } from "@/data/libelles";
import { teinteCours } from "@/lib/scenario-affichage";

// Un seul repère par cours, et seulement s'il est obligatoire : la catégorie d'une option n'aide pas à choisir.
function RepereObligatoire({ categorie }: { categorie: string }) {
  if (!estCategorieObligatoire(categorie)) return null;
  return <span className="text-xs font-semibold text-accent-strong">Obligatoire</span>;
}

// Le seul signal qui change une diplomation : ce cours ne revient que dans un an. Il passe avant les raisons.
function AlerteReport({ alerte }: { alerte: string | null }) {
  if (!alerte) return null;
  return (
    <p className="flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2 text-sm font-semibold text-foreground">
      <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {alerte}
    </p>
  );
}

// Gestes sur un cours proposé : le garder dans chaque scénario, ou ne plus jamais le voir.
export interface ActionsCours {
  estGarde: (id: string) => boolean;
  peutGarder: boolean;
  estOccupe: boolean;
  onGarder: (id: string) => void;
  onEcarter: (id: string) => void;
}

function BoutonsCours({ id, code, actions }: { id: string; code: string; actions: ActionsCours }) {
  const estGarde = actions.estGarde(id);
  return (
    <div className="flex w-full shrink-0 gap-1.5 self-start pl-5.5 sm:w-auto sm:pl-0 print:hidden">
      <button
        type="button"
        aria-pressed={estGarde}
        disabled={actions.estOccupe || (!estGarde && !actions.peutGarder)}
        onClick={() => actions.onGarder(id)}
        title={estGarde ? "Ne plus garder ce cours" : "Garder ce cours dans chaque horaire"}
        aria-label={estGarde ? `Ne plus garder ${code}` : `Garder ${code}`}
        className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-xs text-muted-foreground hover:bg-muted aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-strong disabled:opacity-50"
      >
        <Pin className="h-3.5 w-3.5" aria-hidden /> {estGarde ? "Gardé" : "Garder"}
      </button>
      <button
        type="button"
        disabled={actions.estOccupe}
        onClick={() => actions.onEcarter(id)}
        title="Ne plus me proposer ce cours"
        aria-label={`Écarter ${code}`}
        className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-xs text-muted-foreground hover:bg-muted disabled:opacity-50"
      >
        <Ban className="h-3.5 w-3.5" aria-hidden /> Écarter
      </button>
    </div>
  );
}

// Une raison principale, lisible d'un coup d'œil ; les autres au clic.
function Raisons({ raisons }: { raisons: string[] }) {
  const [principale, ...autres] = raisons;
  if (!principale) return null;
  return (
    <div className="text-sm text-accent-strong">
      <p>{principale}</p>
      {autres.length > 0 && (
        <details className="mt-1 text-muted-foreground">
          <summary className="cursor-pointer text-xs">
            {autres.length === 1 ? "Une autre raison" : `${autres.length} autres raisons`}
          </summary>
          <ul className="mt-1 space-y-0.5 text-xs">
            {autres.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

// La liste dit ce que le calendrier ne montre pas : titre complet, groupe, langue, raisons.
export function ListeCours({
  cours,
  actions,
  onOuvrir,
}: {
  cours: CoursPropose[];
  actions?: ActionsCours | undefined;
  onOuvrir: (cours: CoursPropose) => void;
}) {
  return (
    <ul className="divide-y divide-border">
      {cours.map((c, index) => (
        <li key={c.id} className="flex flex-wrap gap-3 py-4 first:pt-0 last:pb-0 sm:flex-nowrap">
          <span
            aria-hidden
            className={`${c.alerte_report ? "pastille-cours-rare" : "pastille-cours"} mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full`}
            style={{ ["--teinte" as string]: teinteCours(index) }}
          />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <button
                type="button"
                onClick={() => onOuvrir(c)}
                className="text-left font-semibold underline-offset-4 hover:underline"
                aria-label={`Fiche du cours ${c.code} ${c.titre}`}
              >
                <span className="chiffres text-primary">{c.code}</span>{" "}
                <span className="text-foreground">{c.titre}</span>
              </button>
              <RepereObligatoire categorie={c.categorie} />
            </div>
            <p className="chiffres text-sm text-muted-foreground">
              {c.seances.map((s) => `${jourLabel(s.jour_iso)} ${s.debut} à ${s.fin}`).join(", ")}
              {c.groupe && ` · groupe ${c.groupe}`}
              {c.lieu && ` · ${c.lieu}`}
              {c.langue && ` · ${LIBELLE_LANGUE[c.langue]}`}
            </p>
            <AlerteReport alerte={c.alerte_report} />
            <Raisons raisons={c.raisons} />
            {c.remarques.map((r) => (
              <p key={r} className="flex items-center gap-1.5 text-xs text-warning-foreground">
                <Clock className="h-3.5 w-3.5" aria-hidden /> {r}
              </p>
            ))}
          </div>
          {actions && <BoutonsCours id={c.id} code={c.code} actions={actions} />}
        </li>
      ))}
    </ul>
  );
}
