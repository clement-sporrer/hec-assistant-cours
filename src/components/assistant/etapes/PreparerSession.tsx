import { ChevronDown, SlidersHorizontal } from "lucide-react";
import type { Preferences } from "@/domain/etudiant/preferences";
import { natureCategorie } from "@/domain/catalogue";
import type { Referentiel } from "@/domain/etudiant/recommandation";
import { champsManquantsSession, type Brouillon } from "@/lib/fichiers/brouillon";
import { EtapeEnvies } from "@/components/assistant/etapes/EtapeEnvies";
import { EtapeSemaine } from "@/components/assistant/etapes/EtapeSemaine";
import { libelleSession } from "@/data/sessions";
import { PrecisionsNombre } from "@/components/assistant/etapes/PrecisionsNombre";
import { coursDuProgramme, varianteAnglaise } from "@/lib/cours-du-programme";
import { uneLigneParCours } from "@/data/codes-cours";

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
  (p.interets.familles ?? []).length > 0 ||
  (p.interets.texte ?? "").trim() !== "" ||
  p.priorite !== "obligatoires" ||
  p.langues.length < 2 ||
  p.nombre_obligatoires !== null ||
  p.nombre_cours.imperatif;

// Préparer une session : un écran, une question, la semaine. La session et le nombre de cours sont préremplis ;
// le reste est replié dans « Affiner ». Le dossier se modifie ailleurs (« Mon dossier »).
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
      className="entree mx-auto max-w-3xl space-y-7"
      onSubmit={(e) => {
        e.preventDefault();
        if (manque.length === 0) soumettre();
      }}
    >
      <header className="space-y-2">
        <h1 className="text-3xl text-primary sm:text-4xl">
          {brouillon.session_cible
            ? `Votre semaine, ${libelleSession(brouillon.session_cible).toLowerCase()}`
            : "Votre semaine"}
        </h1>
        <p className="mesure text-muted-foreground">
          Touchez une plage : une fois pour l'éviter, deux pour la bloquer. Credo place vos cours
          dans le reste.
        </p>
      </header>

      <EtapeSemaine
        sessions={referentiel.sessions}
        sessionCible={brouillon.session_cible}
        setSessionCible={(session_cible) => set({ session_cible })}
        preferences={brouillon.preferences}
        setPreferences={setPreferences}
      />

      <details className="group border-y border-border" open={aDesEnvies(brouillon.preferences)}>
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
          <SlidersHorizontal className="h-5 w-5 shrink-0 text-accent" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-primary">Affiner</span>
            <span className="block text-sm text-muted-foreground">
              Facultatif : garder ou écarter un cours, vos intérêts, la langue.
            </span>
          </span>
          <ChevronDown
            className="h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
            aria-hidden
          />
        </summary>
        <div className="space-y-9 pb-7 pt-3">
          <PrecisionsNombre preferences={brouillon.preferences} setPreferences={setPreferences} />
          <EtapeEnvies
            famillesDisponibles={referentiel.familles}
            coursProposables={proposables}
            preferences={brouillon.preferences}
            setPreferences={setPreferences}
          />
        </div>
      </details>

      <div className="barre-action -mx-4 flex flex-wrap items-center justify-end gap-x-4 gap-y-2 px-4 py-3 sm:mx-0 sm:rounded-lg sm:px-0 sm:shadow-none sm:backdrop-filter-none md:static md:bg-transparent">
        {manque.length > 0 && (
          <span className="text-sm text-muted-foreground">Choisissez {manque.join(" et ")}.</span>
        )}
        <button
          type="submit"
          className="btn-primary w-full sm:w-auto"
          disabled={manque.length > 0 || estOccupe}
        >
          Voir mes horaires
        </button>
      </div>
    </form>
  );
}
