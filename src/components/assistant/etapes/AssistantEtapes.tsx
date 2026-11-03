import { ArrowLeft } from "lucide-react";
import type { Preferences } from "@/domain/preferences";
import { natureCategorie } from "@/domain/catalogue";
import type { Referentiel } from "@/domain/recommandation";
import { champsManquantsSession, type Brouillon } from "@/components/assistant/etapes/brouillon";
import { EtapeEnvies } from "@/components/assistant/etapes/EtapeEnvies";
import { EtapeSemaine } from "@/components/assistant/etapes/EtapeSemaine";
import { Progression } from "@/components/assistant/etapes/Progression";
import { DERNIERE_ETAPE as DERNIERE, ETAPES } from "@/data/etapes";
import { etiquettesDuCode } from "@/data/etiquettes";
import { coursDuProgramme, uneLigneParCours, varianteAnglaise } from "@/lib/cours-du-programme";

const CATEGORIE_PREPARATION = "preparation";

// Cours qu'on peut encore demander : du programme, pas déjà faits (ni leur variante), hors préparation.
function coursProposables(referentiel: Referentiel, brouillon: Brouillon) {
  const duProgramme = coursDuProgramme(
    referentiel.cours,
    brouillon.programme,
    brouillon.cheminement,
  );
  const estFait = (id: string | undefined) => !!id && brouillon.cours_reussis.includes(id);
  return uneLigneParCours(duProgramme).filter(
    (c) =>
      natureCategorie(c.categorie) !== CATEGORIE_PREPARATION &&
      !estFait(c.id) &&
      !estFait(varianteAnglaise(c, duProgramme)),
  );
}

interface Props {
  referentiel: Referentiel;
  brouillon: Brouillon;
  onBrouillon: React.Dispatch<React.SetStateAction<Brouillon>>;
  etape: number;
  onEtape: (i: number) => void;
  onSoumettre: () => void;
  estOccupe: boolean;
}

// Préparer une session : la session et la semaine, puis les envies. Le dossier se modifie ailleurs (« Mon dossier »).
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
  const manqueSession = champsManquantsSession(brouillon);
  const manque = etape === 0 ? manqueSession : [];
  const proposables = coursProposables(referentiel, brouillon);
  // Un thème sans cours dans le programme choisi n'est pas proposé.
  const etiquettesDisponibles = referentiel.etiquettes.filter((e) =>
    proposables.some((c) => etiquettesDuCode(c.code).some((x) => x.id === e.id)),
  );
  // Un cours imposé devenu fait ou hors programme (dossier modifié) est retiré avant la suite.
  const retirerImposesCaducs = () =>
    setPreferences({
      cours_imposes: brouillon.preferences.cours_imposes.filter((id) =>
        proposables.some((c) => c.id === id),
      ),
    });
  const aller = (cible: number) => {
    if (etape === 0) retirerImposesCaducs();
    onEtape(cible);
  };
  const avancer = () => (etape === DERNIERE ? onSoumettre() : aller(etape + 1));

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <Progression
        courante={etape}
        estDossierComplet={manqueSession.length === 0}
        onAller={aller}
      />

      <form
        className="surface space-y-9 p-6 sm:p-9"
        onSubmit={(e) => {
          e.preventDefault();
          if (manque.length === 0) avancer();
        }}
      >
        <header className="space-y-1">
          <h2 className="text-xl font-semibold text-primary">{ETAPES[etape]?.nom}</h2>
          <p className="text-sm text-muted-foreground">{ETAPES[etape]?.but}</p>
        </header>
        {etape === 0 && (
          <EtapeSemaine
            sessions={referentiel.sessions}
            sessionCible={brouillon.session_cible}
            setSessionCible={(session_cible) => set({ session_cible })}
            preferences={brouillon.preferences}
            setPreferences={setPreferences}
          />
        )}
        {etape === 1 && (
          <EtapeEnvies
            domainesDisponibles={referentiel.domaines}
            etiquettesDisponibles={etiquettesDisponibles}
            coursProposables={proposables}
            preferences={brouillon.preferences}
            setPreferences={setPreferences}
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
          {etape > 0 && (
            <button type="button" className="btn-secondary" onClick={() => onEtape(etape - 1)}>
              <ArrowLeft className="h-4 w-4" /> Retour
            </button>
          )}
          {(etape === 0 || manque.length > 0) && (
            <span className="text-sm text-muted-foreground">
              {manque.length > 0
                ? `Choisissez ${manque.join(" et ")}.`
                : "Tout est prêt pour la suite."}
            </span>
          )}
          <button type="submit" className="btn-primary" disabled={manque.length > 0 || estOccupe}>
            {etape === DERNIERE ? <>Voir mes horaires</> : <>Continuer</>}
          </button>
        </div>
      </form>
    </div>
  );
}
