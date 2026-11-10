import type { BilanProgramme } from "@/domain/bilan";
import { phraseEtat, sessionAvecArticle } from "@/lib/phrase-etat";
import { pluriel } from "@/lib/scenario-affichage";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { ProgressionBlocs } from "@/components/assistant/resultats/ProgressionBlocs";
import { BilanCredits } from "@/components/accueil/BilanCredits";
import { FenetresUniques } from "@/components/accueil/FenetresUniques";
import { ListeCoursBilan } from "@/components/accueil/ListeCoursBilan";
import { ConseilsDirection } from "@/components/accueil/ConseilsDirection";
import { ECOLE } from "@/data/ecole";
import { Squelette } from "@/components/mise-en-page/Squelette";

// « Où j'en suis » : une phrase d'état, une action, puis les crédits faits face aux crédits requis.
// Rien n'y estime les sessions à venir. Tout vient du moteur ; cette page met en forme.
export function Accueil({
  programme,
  titreProgramme,
  parcours,
  bilan,
  erreur,
  sessionAPreparer,
  onPreparer,
  onModifierDossier,
}: {
  // Identifiant du programme : les recommandations de sa direction en dépendent.
  programme: string;
  titreProgramme: string;
  parcours: string | null;
  bilan: BilanProgramme | null;
  erreur: string | null;
  sessionAPreparer: string;
  onPreparer: () => void;
  onModifierDossier: () => void;
}) {
  if (erreur)
    return (
      <div className="mx-auto max-w-2xl">
        <BanniereEchec echec={{ titre: "Bilan indisponible", detail: erreur }} />
      </div>
    );
  if (!bilan)
    return (
      <div className="mx-auto max-w-2xl">
        <Squelette message="Calcul de votre bilan…" lignes={5} />
      </div>
    );

  return (
    <div className="mx-auto max-w-2xl space-y-10">
      <header className="space-y-5">
        <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">
          {phraseEtat(bilan.credits, parcours)}
        </h1>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <button type="button" className="btn-primary" onClick={onPreparer}>
            Préparer {sessionAvecArticle(sessionAPreparer)}
          </button>
          <p className="text-sm text-muted-foreground">
            {titreProgramme} · exigences {bilan.version} ·{" "}
            <button
              type="button"
              className="font-semibold text-primary underline"
              onClick={onModifierDossier}
            >
              Modifier mon dossier
            </button>
          </p>
        </div>
      </header>

      {!bilan.est_version_admission && (
        <p
          role="status"
          className="rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning-foreground"
        >
          <span className="font-semibold">Ce bilan suit les exigences {bilan.version}.</span> Vous
          avez été admis une autre année : votre grille peut différer, et un cours affiché « à faire
          » peut ne pas vous être demandé. Vérifiez votre structure dans {ECOLE.portail}.
        </p>
      )}

      <FenetresUniques rares={bilan.rares} />

      <ConseilsDirection programme={programme} />

      <BilanCredits blocs={bilan.blocs} credits={bilan.credits} parcours={parcours} />

      <details className="border-t border-border pt-5">
        <summary className="cursor-pointer font-semibold text-primary">
          Le détail par bloc et les cours obligatoires qui restent
        </summary>
        <div className="mt-6 space-y-10">
          <ProgressionBlocs blocs={bilan.blocs} estCreditsPresumes={bilan.est_credits_presumes} />
          <ListeCoursBilan
            titre="Obligatoires qui restent"
            aide={pluriel(bilan.obligatoires_restants.length, "cours obligatoire") + " à faire."}
            cours={bilan.obligatoires_restants}
            vide="Tous vos cours obligatoires sont faits."
          />
        </div>
      </details>
    </div>
  );
}
