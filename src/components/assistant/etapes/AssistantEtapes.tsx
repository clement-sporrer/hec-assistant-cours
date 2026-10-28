import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import type { Preferences } from "@/domain/preferences";
import type { Referentiel } from "@/domain/recommandation";
import { champsManquants, type Brouillon } from "@/components/assistant/etapes/brouillon";
import { EtapeDossier } from "@/components/assistant/etapes/EtapeDossier";
import { EtapeEnvies } from "@/components/assistant/etapes/EtapeEnvies";
import { EtapeSemaine } from "@/components/assistant/etapes/EtapeSemaine";
import { ETAPES, Progression } from "@/components/assistant/etapes/Progression";

const DERNIERE = ETAPES.length - 1;

interface Props {
  referentiel: Referentiel;
  brouillon: Brouillon;
  onBrouillon: React.Dispatch<React.SetStateAction<Brouillon>>;
  etape: number;
  onEtape: (i: number) => void;
  onSoumettre: () => void;
  estOccupe: boolean;
}

export function AssistantEtapes({
  referentiel,
  brouillon,
  onBrouillon,
  etape,
  onEtape,
  onSoumettre,
  estOccupe,
}: Props) {
  // Mises à jour fonctionnelles : une réponse asynchrone (import du relevé) n'écrase pas une saisie faite entre-temps.
  const set = (b: Partial<Brouillon>) => onBrouillon((precedent) => ({ ...precedent, ...b }));
  const setPreferences = (p: Partial<Preferences>) =>
    onBrouillon((precedent) => ({ ...precedent, preferences: { ...precedent.preferences, ...p } }));
  const ajouterCoursFaits = (ids: string[]) =>
    onBrouillon((precedent) => ({
      ...precedent,
      cours_reussis: [...new Set([...precedent.cours_reussis, ...ids])],
    }));
  const manque = etape === 0 ? champsManquants(brouillon) : [];
  const avancer = () => (etape === DERNIERE ? onSoumettre() : onEtape(etape + 1));

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <Progression courante={etape} onAller={onEtape} />

      <form
        className="surface space-y-9 p-6 sm:p-9"
        onSubmit={(e) => {
          e.preventDefault();
          if (manque.length === 0) avancer();
        }}
      >
        {etape === 0 && (
          <EtapeDossier
            referentiel={referentiel}
            brouillon={brouillon}
            set={set}
            ajouterCoursFaits={ajouterCoursFaits}
          />
        )}
        {etape === 1 && (
          <EtapeSemaine preferences={brouillon.preferences} setPreferences={setPreferences} />
        )}
        {etape === 2 && (
          <EtapeEnvies
            domainesDisponibles={referentiel.domaines}
            preferences={brouillon.preferences}
            setPreferences={setPreferences}
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
          {etape > 0 ? (
            <button type="button" className="btn-secondary" onClick={() => onEtape(etape - 1)}>
              <ArrowLeft className="h-4 w-4" /> Retour
            </button>
          ) : (
            <span className="text-sm text-muted-foreground">
              {manque.length > 0
                ? `Choisissez ${manque.join(" et ")}.`
                : "Tout est prêt pour la suite."}
            </span>
          )}
          <button type="submit" className="btn-primary" disabled={manque.length > 0 || estOccupe}>
            {etape === DERNIERE ? (
              <>
                <Sparkles className="h-4 w-4" /> Voir mes scénarios
              </>
            ) : (
              <>
                Continuer <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
