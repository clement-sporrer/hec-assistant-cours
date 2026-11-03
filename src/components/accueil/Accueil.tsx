import { ArrowRight, Pencil } from "lucide-react";
import type { BilanProgramme, CoursRare } from "@/domain/bilan";
import { SAISON_DANS_LA_PHRASE } from "@/data/libelles";
import { pluriel } from "@/lib/scenario-affichage";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { ProgressionBlocs } from "@/components/assistant/resultats/ProgressionBlocs";
import { CarteCredits } from "@/components/accueil/CarteCredits";
import { ListeCoursBilan } from "@/components/accueil/ListeCoursBilan";

// Une option rare n'est qu'un choix parmi d'autres : repliée, pour ne pas noyer les obligatoires.
function OptionsRares({ options }: { options: CoursRare[] }) {
  if (options.length === 0) return null;
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-muted-foreground">
        {pluriel(options.length, "cours à option aussi donné", "cours à option aussi donnés")} une
        seule saison
      </summary>
      <ul className="mt-2 divide-y divide-border">
        {options.map((c) => (
          <li key={c.code} className="py-1.5">
            <span className="chiffres font-semibold">{c.code}</span> {c.titre}{" "}
            <span className="text-xs text-muted-foreground">
              ({SAISON_DANS_LA_PHRASE[c.saison]})
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}

// « Où j'en suis » : le dossier face au programme, avant toute session. Tout vient du moteur.
export function Accueil({
  titreProgramme,
  bilan,
  erreur,
  estOccupe,
  onPreparer,
  onModifierDossier,
  planification,
  actions,
}: {
  titreProgramme: string;
  bilan: BilanProgramme | null;
  erreur: string | null;
  estOccupe: boolean;
  onPreparer: () => void;
  onModifierDossier: () => void;
  // Plan jusqu'à la fin des cours, calculé à part (plus long que le bilan).
  planification: React.ReactNode;
  actions: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-primary">Où j'en suis</h1>
          <p className="mt-1 text-muted-foreground">
            {titreProgramme}
            {bilan && ` · exigences de la version ${bilan.version}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" onClick={onModifierDossier}>
            <Pencil className="h-4 w-4" aria-hidden /> Modifier mon dossier
          </button>
          <button type="button" className="btn-primary" onClick={onPreparer}>
            Préparer ma prochaine session <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>

      {erreur && <BanniereEchec echec={{ titre: "Bilan indisponible", detail: erreur }} />}
      {!bilan && !erreur && (
        <p role="status" className="text-sm text-muted-foreground">
          Calcul de votre bilan…
        </p>
      )}
      {bilan && (
        <div
          className="grid gap-6 transition-opacity aria-busy:opacity-60 lg:grid-cols-2"
          aria-busy={estOccupe}
        >
          <div className="space-y-6">
            <CarteCredits credits={bilan.credits} />
            <section className="surface p-5">
              <ProgressionBlocs
                blocs={bilan.blocs}
                estCreditsPresumes={bilan.est_credits_presumes}
              />
            </section>
          </div>
          <div className="space-y-6">
            <ListeCoursBilan
              titre="À ne pas rater"
              aide="Obligatoires donnés une seule saison : les reporter, c'est attendre un an."
              cours={bilan.rares.filter((c) => c.est_obligatoire)}
              vide="Aucun obligatoire qu'il vous reste n'est donné une seule saison."
              detail={(c) => `Donné seulement ${SAISON_DANS_LA_PHRASE[c.saison]}`}
            >
              <OptionsRares options={bilan.rares.filter((c) => !c.est_obligatoire)} />
            </ListeCoursBilan>
            <ListeCoursBilan
              titre="Ce qui débloque la suite"
              aide="Préalables d'autres cours qu'il vous reste : à prendre tôt."
              cours={bilan.debloquants}
              vide="Aucun préalable connu ne bloque vos prochains cours."
              detail={(c) => `Ouvre ${c.debloque.map((d) => d.code).join(", ")}`}
            />
            <ListeCoursBilan
              titre="Obligatoires qui restent"
              aide={pluriel(bilan.obligatoires_restants.length, "cours obligatoire") + " à faire."}
              cours={bilan.obligatoires_restants}
              vide="Tous vos cours obligatoires sont faits."
            />
          </div>
        </div>
      )}
      {bilan && planification}
      {actions}
    </div>
  );
}
