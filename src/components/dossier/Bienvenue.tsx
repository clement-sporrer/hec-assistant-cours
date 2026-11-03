import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import type { ChoixProgramme } from "@/domain/programmes";
import type { Referentiel } from "@/domain/recommandation";
import { ACCROCHE } from "@/data/produit";
import { champsManquants, type Brouillon } from "@/components/assistant/etapes/brouillon";
import { ChampAdmission } from "@/components/dossier/ChampAdmission";
import { ChampCoursFaits } from "@/components/dossier/ChampCoursFaits";
import { ChampEcole } from "@/components/dossier/ChampEcole";
import { ChampProgramme } from "@/components/dossier/ChampProgramme";
import { useFocusTitre } from "@/hooks/use-focus-titre";

const QUESTIONS = [
  "Votre école et votre programme",
  "Quand avez-vous commencé ?",
  "Quels cours avez-vous déjà faits ?",
] as const;
const DERNIERE = QUESTIONS.length - 1;

// Première visite : trois questions, une par écran, puis le bilan. Rien d'autre n'est demandé ici.
export function Bienvenue({
  programmes,
  referentiel,
  estReferentielPret,
  brouillon,
  set,
  ajouterCoursFaits,
  onTerminer,
  importer,
}: {
  programmes: ChoixProgramme[];
  referentiel: Referentiel;
  estReferentielPret: boolean;
  brouillon: Brouillon;
  set: (b: Partial<Brouillon>) => void;
  ajouterCoursFaits: (ids: string[]) => void;
  onTerminer: () => void;
  // Reprendre un dossier exporté sur un autre appareil, sans répondre aux questions.
  importer: React.ReactNode;
}) {
  const [question, setQuestion] = useState(0);
  const [aChoisiProgramme, setAChoisiProgramme] = useState(false);
  const parcours = programmes.find((p) => p.id === brouillon.programme)?.parcours ?? [];
  const manque =
    question === 0 && !aChoisiProgramme
      ? ["votre programme"]
      : question === 1
        ? champsManquants(brouillon, parcours)
        : [];
  const conteneur = useFocusTitre<HTMLDivElement>(question);
  const estDerniere = question === DERNIERE;
  const avancer = () => (estDerniere ? onTerminer() : setQuestion(question + 1));

  return (
    <div ref={conteneur} className="mx-auto max-w-2xl space-y-8">
      {question === 0 && (
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">{ACCROCHE}</h1>
          <p className="text-lg text-muted-foreground">
            Trois questions, puis votre bilan : les crédits faits et ce qu'il vous reste. Vos
            réponses restent sur cet appareil.
          </p>
        </div>
      )}

      <form
        className="surface space-y-8 p-6 sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          if (manque.length === 0) avancer();
        }}
      >
        <header className="space-y-1">
          <p className="chiffres text-sm text-muted-foreground">
            Question {question + 1} sur {QUESTIONS.length}
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-primary">{QUESTIONS[question]}</h2>
        </header>

        {question === 0 && <ChampEcole />}
        {question === 0 && (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">Programme</p>
            <ChampProgramme
              programmes={programmes}
              brouillon={brouillon}
              set={set}
              estRechercheOuverte={!aChoisiProgramme}
              onChoisi={() => setAChoisiProgramme(true)}
            />
          </div>
        )}
        {question === 1 && <ChampAdmission parcours={parcours} brouillon={brouillon} set={set} />}
        {question === 2 && (
          <ChampCoursFaits
            referentiel={referentiel}
            estReferentielPret={estReferentielPret}
            brouillon={brouillon}
            set={set}
            ajouterCoursFaits={ajouterCoursFaits}
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
          {question > 0 ? (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setQuestion(question - 1)}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden /> Retour
            </button>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap items-center gap-3">
            {manque.length > 0 && (
              <span className="text-sm text-muted-foreground">
                Choisissez {manque.join(" et ")}.
              </span>
            )}
            <button type="submit" className="btn-primary" disabled={manque.length > 0}>
              {estDerniere ? "Voir mon bilan" : "Continuer"}
            </button>
          </div>
        </div>
      </form>

      {question === 0 && importer}
    </div>
  );
}
