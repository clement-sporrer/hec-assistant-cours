import type { Preferences } from "@/domain/preferences";
import { natureCategorie } from "@/domain/catalogue";
import type { Referentiel } from "@/domain/recommandation";
import { champsManquantsSession, type Brouillon } from "@/components/assistant/etapes/brouillon";
import { EtapeEnvies } from "@/components/assistant/etapes/EtapeEnvies";
import { EtapeSemaine } from "@/components/assistant/etapes/EtapeSemaine";
import { etiquettesDuCode } from "@/data/etiquettes";
import { sessionAvecArticle } from "@/lib/phrase-etat";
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
  onSoumettre: () => void;
  estOccupe: boolean;
}

// Vrai dès qu'une envie est réglée : « Affiner » s'ouvre alors de lui-même pour qu'on la retrouve.
const aDesEnvies = (p: Preferences) =>
  p.cours_imposes.length > 0 ||
  p.cours_exclus.length > 0 ||
  p.interets.domaines.length > 0 ||
  p.interets.etiquettes.length > 0 ||
  (p.interets.texte ?? "").trim() !== "" ||
  p.priorite !== "obligatoires" ||
  p.langues.length < 2;

// Préparer une session sur un seul écran : la session, le nombre de cours, la semaine ; le reste est replié dans
// « Affiner ». Le dossier se modifie ailleurs (« Mon dossier »).
export function PreparerSession({
  referentiel,
  brouillon,
  onBrouillon,
  onSoumettre,
  estOccupe,
}: Props) {
  const set = (b: Partial<Brouillon>) => onBrouillon((precedent) => ({ ...precedent, ...b }));
  const setPreferences = (p: Partial<Preferences>) =>
    onBrouillon((precedent) => ({ ...precedent, preferences: { ...precedent.preferences, ...p } }));
  const manque = champsManquantsSession(brouillon);
  const proposables = coursProposables(referentiel, brouillon);
  // Un thème sans cours dans le programme choisi n'est pas proposé.
  const etiquettesDisponibles = referentiel.etiquettes.filter((e) =>
    proposables.some((c) => etiquettesDuCode(c.code).some((x) => x.id === e.id)),
  );
  // Un cours gardé devenu fait ou hors programme (dossier modifié) est retiré avant la recherche.
  const soumettre = () => {
    setPreferences({
      cours_imposes: brouillon.preferences.cours_imposes.filter((id) =>
        proposables.some((c) => c.id === id),
      ),
    });
    onSoumettre();
  };

  return (
    <form
      className="mx-auto max-w-3xl space-y-8"
      onSubmit={(e) => {
        e.preventDefault();
        if (manque.length === 0) soumettre();
      }}
    >
      <h1 className="text-3xl font-bold tracking-tight text-primary">
        {brouillon.session_cible
          ? `Préparer ${sessionAvecArticle(brouillon.session_cible)}`
          : "Préparer une session"}
      </h1>

      <div className="surface space-y-9 p-6 sm:p-8">
        <EtapeSemaine
          sessions={referentiel.sessions}
          sessionCible={brouillon.session_cible}
          setSessionCible={(session_cible) => set({ session_cible })}
          preferences={brouillon.preferences}
          setPreferences={setPreferences}
        />

        <details className="border-t border-border pt-6" open={aDesEnvies(brouillon.preferences)}>
          <summary className="cursor-pointer font-semibold text-primary">
            Affiner (facultatif)
            <span className="ml-2 font-normal text-muted-foreground">
              cours à garder ou à écarter, intérêts, langues
            </span>
          </summary>
          <div className="mt-8">
            <EtapeEnvies
              domainesDisponibles={referentiel.domaines}
              etiquettesDisponibles={etiquettesDisponibles}
              coursProposables={proposables}
              preferences={brouillon.preferences}
              setPreferences={setPreferences}
            />
          </div>
        </details>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {manque.length > 0 && (
          <span className="text-sm text-muted-foreground">Choisissez {manque.join(" et ")}.</span>
        )}
        <button type="submit" className="btn-primary" disabled={manque.length > 0 || estOccupe}>
          Voir mes horaires
        </button>
      </div>
    </form>
  );
}
