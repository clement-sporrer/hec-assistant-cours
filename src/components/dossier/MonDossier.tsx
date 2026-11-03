import type { ChoixProgramme } from "@/domain/programmes";
import type { Referentiel } from "@/domain/recommandation";
import { champsManquants, type Brouillon } from "@/components/assistant/etapes/brouillon";
import { Champ } from "@/components/assistant/etapes/Champ";
import { ChampAdmission } from "@/components/dossier/ChampAdmission";
import { ChampCoursFaits } from "@/components/dossier/ChampCoursFaits";
import { ChampProgramme } from "@/components/dossier/ChampProgramme";
import { ReglagesFacultatifs } from "@/components/dossier/ReglagesFacultatifs";

// Le seul endroit où l'étudiant modifie son dossier : tout sur une page, enregistré à chaque changement.
export function MonDossier({
  programmes,
  referentiel,
  estReferentielPret,
  brouillon,
  set,
  ajouterCoursFaits,
  onRetour,
  actions,
}: {
  programmes: ChoixProgramme[];
  referentiel: Referentiel;
  estReferentielPret: boolean;
  brouillon: Brouillon;
  set: (b: Partial<Brouillon>) => void;
  ajouterCoursFaits: (ids: string[]) => void;
  onRetour: () => void;
  actions: React.ReactNode;
}) {
  const parcours = programmes.find((p) => p.id === brouillon.programme)?.parcours ?? [];
  const manque = champsManquants(brouillon, parcours);
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-primary">Mon dossier</h1>
          <p className="mt-1 text-muted-foreground">
            Chaque changement est enregistré sur cet appareil.
          </p>
        </div>
        <button
          type="button"
          className="btn-primary"
          disabled={manque.length > 0}
          onClick={onRetour}
        >
          Voir mon bilan
        </button>
      </div>
      {manque.length > 0 && (
        <p role="status" className="text-sm text-warning-foreground">
          Il manque {manque.join(" et ")}.
        </p>
      )}

      <div className="surface space-y-10 p-6 sm:p-8">
        <Champ titre="Programme">
          <ChampProgramme programmes={programmes} brouillon={brouillon} set={set} />
        </Champ>
        <ChampAdmission parcours={parcours} brouillon={brouillon} set={set} />
        <Champ titre="Cours déjà faits ou en cours" aide="La version française ou anglaise compte.">
          <ChampCoursFaits
            referentiel={referentiel}
            estReferentielPret={estReferentielPret}
            brouillon={brouillon}
            set={set}
            ajouterCoursFaits={ajouterCoursFaits}
          />
        </Champ>
        <ReglagesFacultatifs brouillon={brouillon} set={set} />
      </div>
      {actions}
    </div>
  );
}
