import type { BilanProgramme, CreditsBilan } from "@/domain/etudiant/bilan";
import { phraseEtat, sessionAvecArticle } from "@/lib/texte/phrase-etat";
import { pluriel } from "@/lib/affichage/scenario-affichage";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { ProgressionBlocs } from "@/components/assistant/resultats/scenarios/ProgressionBlocs";
import { BilanCredits } from "@/components/accueil/BilanCredits";
import { FenetresUniques } from "@/components/accueil/FenetresUniques";
import { ListeCoursBilan } from "@/components/accueil/ListeCoursBilan";
import { ConseilsDirection } from "@/components/accueil/ConseilsDirection";
import { ECOLE } from "@/data/marque/ecole";
import { Squelette } from "@/components/mise-en-page/Squelette";

// Le diplôme en une ligne : ce qui est fait, sur le total. La seule jauge épaisse de l'outil.
function JaugeDiplome({ credits }: { credits: CreditsBilan }) {
  const part = credits.total === 0 ? 0 : Math.min(100, (credits.faits / credits.total) * 100);
  return (
    <div className="space-y-2">
      <div
        role="img"
        aria-label={`${credits.faits} crédits faits sur ${credits.total}`}
        className="h-3 overflow-hidden rounded-full bg-border"
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${part}%` }} />
      </div>
      <p className="chiffres flex justify-between text-sm text-muted-foreground">
        <span>
          <span className="font-semibold text-foreground">{credits.faits}</span> crédits faits
        </span>
        <span>{credits.total} au total</span>
      </p>
    </div>
  );
}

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
    <div className="entree mx-auto max-w-2xl space-y-10">
      <header className="space-y-6">
        <h1 className="text-[1.75rem] text-primary sm:text-4xl">
          {phraseEtat(bilan.credits, parcours)}
        </h1>
        {bilan.credits && <JaugeDiplome credits={bilan.credits} />}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <button type="button" className="btn-primary w-full sm:w-auto" onClick={onPreparer}>
            Préparer {sessionAvecArticle(sessionAPreparer)}
          </button>
          <p className="mesure text-sm text-muted-foreground">
            {titreProgramme} · exigences {bilan.version} ·{" "}
            <button
              type="button"
              className="-my-3 inline-block py-3 font-semibold text-accent underline-offset-4 hover:underline"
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
          className="mesure rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning-foreground"
        >
          <span className="font-semibold">Ce bilan suit les exigences {bilan.version}.</span> Vous
          avez été admis une autre année : votre grille peut différer, et un cours affiché « à faire
          » peut ne pas vous être demandé. Vérifiez votre structure dans {ECOLE.portail}.
        </p>
      )}

      <FenetresUniques rares={bilan.rares} />

      <ConseilsDirection programme={programme} />

      <BilanCredits blocs={bilan.blocs} credits={bilan.credits} parcours={parcours} />

      <ListeCoursBilan
        titre="Cours déjà faits"
        aide={
          bilan.cours_faits.length === 0
            ? "Ajoutez-les dans votre dossier : le bilan et vos horaires en dépendent."
            : `${pluriel(bilan.cours_faits.length, "cours", "cours")} comptés dans ce bilan.`
        }
        cours={bilan.cours_faits}
        vide="Aucun cours déclaré fait."
        detail={(c) =>
          [
            c.credits === null ? "crédits non publiés" : pluriel(c.credits, "crédit"),
            ...(c.est_au_programme ? [] : ["hors de votre programme, ne compte dans aucun bloc"]),
          ].join(" · ")
        }
      >
        <button type="button" className="btn-secondary" onClick={onModifierDossier}>
          {bilan.cours_faits.length === 0 ? "Ajouter mes cours faits" : "Corriger la liste"}
        </button>
      </ListeCoursBilan>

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
