import type { BilanProgramme, CoursRare } from "@/domain/bilan";
import type { Plan } from "@/domain/plan";
import { SAISON_DANS_LA_PHRASE } from "@/data/libelles";
import { phraseEtat, phraseFin, sessionAvecArticle } from "@/lib/phrase-etat";
import { pluriel } from "@/lib/scenario-affichage";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { ProgressionBlocs } from "@/components/assistant/resultats/ProgressionBlocs";
import { CarteCredits } from "@/components/accueil/CarteCredits";
import { ListeCoursBilan } from "@/components/accueil/ListeCoursBilan";
import { Squelette } from "@/components/mise-en-page/Squelette";

// Une option rare n'est qu'un choix parmi d'autres : citée dans le détail, jamais en tête.
function OptionsRares({ options }: { options: CoursRare[] }) {
  if (options.length === 0) return null;
  return (
    <ListeCoursBilan
      titre={
        pluriel(options.length, "cours à option donné", "cours à option donnés") +
        " une seule saison"
      }
      aide="À garder en tête si l'un d'eux vous intéresse."
      cours={options}
      vide=""
      detail={(c) => `Donné seulement ${SAISON_DANS_LA_PHRASE[c.saison]}`}
    />
  );
}

// « Où j'en suis » se lit de haut en bas : une phrase d'état, une action, ce qu'il ne faut pas rater, le parcours
// jusqu'à la fin, puis le détail replié. Tout vient du moteur ; cette page met en forme.
export function Accueil({
  titreProgramme,
  parcours,
  bilan,
  erreur,
  plan,
  sessionAPreparer,
  onPreparer,
  onModifierDossier,
  planification,
}: {
  titreProgramme: string;
  parcours: string | null;
  bilan: BilanProgramme | null;
  erreur: string | null;
  plan: Plan | null;
  sessionAPreparer: string;
  onPreparer: () => void;
  onModifierDossier: () => void;
  // Frise des sessions jusqu'à la fin des cours, calculée à part (plus longue que le bilan).
  planification: React.ReactNode;
}) {
  if (erreur)
    return (
      <div className="mx-auto max-w-3xl">
        <BanniereEchec echec={{ titre: "Bilan indisponible", detail: erreur }} />
      </div>
    );
  if (!bilan)
    return (
      <div className="mx-auto max-w-3xl">
        <Squelette message="Calcul de votre bilan…" lignes={5} />
      </div>
    );

  const fin = phraseFin(plan);
  const rares = bilan.rares.filter((c) => c.est_obligatoire);
  return (
    <div className="mx-auto max-w-3xl space-y-12">
      <header className="space-y-5">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">
            {phraseEtat(bilan.credits, parcours)}
          </h1>
          {fin ? (
            <p className="text-xl text-foreground">{fin}</p>
          ) : (
            <div className="h-7 w-2/3 rounded bg-muted motion-safe:animate-pulse" aria-hidden />
          )}
        </div>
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

      {rares.length > 0 && (
        <ListeCoursBilan
          titre="À ne pas rater"
          aide="Obligatoires donnés une seule saison : les reporter, c'est attendre un an."
          cours={rares}
          vide=""
          detail={(c) => `Donné seulement ${SAISON_DANS_LA_PHRASE[c.saison]}`}
        />
      )}

      {planification}

      <details className="group border-t border-border pt-5">
        <summary className="cursor-pointer font-semibold text-primary">
          Le détail de votre programme
        </summary>
        <div className="mt-6 space-y-10">
          <CarteCredits credits={bilan.credits} />
          <ProgressionBlocs blocs={bilan.blocs} estCreditsPresumes={bilan.est_credits_presumes} />
          <ListeCoursBilan
            titre="Ce qui débloque la suite"
            aide="Cours à suivre avant d'autres qu'il vous reste : à prendre tôt."
            cours={bilan.debloquants}
            vide="Aucun cours connu n'en bloque un autre qu'il vous reste."
            detail={(c) => `Ouvre ${c.debloque.map((d) => d.code).join(", ")}`}
          />
          <ListeCoursBilan
            titre="Obligatoires qui restent"
            aide={pluriel(bilan.obligatoires_restants.length, "cours obligatoire") + " à faire."}
            cours={bilan.obligatoires_restants}
            vide="Tous vos cours obligatoires sont faits."
          />
          <OptionsRares options={bilan.rares.filter((c) => !c.est_obligatoire)} />
        </div>
      </details>
    </div>
  );
}
