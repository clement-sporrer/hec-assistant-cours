import type { BlocProgression } from "@/domain/recommandation";
import { CREDITS_PRESUMES_AFFICHES } from "@/data/libelles";

interface Props {
  blocs: BlocProgression[];
  // Crédits du scénario affiché par bloc ; absent quand aucun scénario n'est proposé.
  prevus?: Record<string, number> | undefined;
  lettre?: string | undefined;
  estCreditsPresumes: boolean;
}

const pourcent = (credits: number, total: number) =>
  `${Math.min(100, total === 0 ? 100 : (credits / total) * 100)}%`;

function etatDuBloc(bloc: BlocProgression, total: number) {
  const restant = Math.max(0, bloc.credits_min - total);
  const depasse =
    bloc.credits_max !== null && total > bloc.credits_max
      ? ` · dépasse le maximum de ${bloc.credits_max} crédits`
      : "";
  // Un bloc sans minimum (cours au choix) ne se « complète » pas : il est facultatif.
  if (bloc.credits_min === 0) return `Facultatif${depasse}`;
  if (restant === 0) return `Bloc complété${depasse}`;
  return `Reste ${restant} crédits${depasse}`;
}

function Bloc({ bloc, prevus }: { bloc: BlocProgression; prevus: number }) {
  const total = bloc.credits_faits + prevus;
  // Échelle de la barre : le minimum, ou le maximum pour un bloc facultatif.
  const echelle = bloc.credits_min || bloc.credits_max || 0;
  return (
    <li>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-semibold text-foreground">{bloc.nom}</span>
        <span className="chiffres shrink-0 text-muted-foreground">
          {total} / {echelle} cr.
        </span>
      </div>
      <div
        className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={`${bloc.credits_faits} crédits faits, ${prevus} prévus, ${bloc.credits_min} requis`}
      >
        <div
          className="bg-accent-strong"
          style={{ width: pourcent(bloc.credits_faits, echelle) }}
        />
        <div className="bg-accent" style={{ width: pourcent(prevus, echelle) }} />
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{etatDuBloc(bloc, total)}</p>
    </li>
  );
}

// Où en est l'étudiant dans chaque bloc du programme : fait, prévu par le scénario affiché, restant.
export function ProgressionBlocs({ blocs, prevus = {}, lettre, estCreditsPresumes }: Props) {
  if (blocs.length === 0) return null;
  return (
    <section className="surface p-5" aria-labelledby="progression-blocs">
      <h2 id="progression-blocs" className="font-semibold text-primary">
        Votre progression
      </h2>
      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-3 rounded-sm bg-accent-strong" aria-hidden /> Fait
        </span>
        {lettre && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-3 rounded-sm bg-accent" aria-hidden /> Scénario {lettre}
          </span>
        )}
      </p>
      <ul className="mt-4 space-y-4">
        {blocs.map((b) => (
          <Bloc key={b.id} bloc={b} prevus={prevus[b.id] ?? 0} />
        ))}
      </ul>
      {estCreditsPresumes && (
        <p className="mt-4 text-xs text-warning-foreground">{CREDITS_PRESUMES_AFFICHES}</p>
      )}
    </section>
  );
}
