import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import type { Preferences } from "@/domain/preferences";
import type { Ajustement, CoursReferentiel, Reponse, Requete } from "@/domain/recommandation";
import { LETTRES, pluriel } from "@/lib/scenario-affichage";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { AucuneSolution } from "@/components/assistant/resultats/AucuneSolution";
import { BarreRecherche } from "@/components/assistant/resultats/BarreRecherche";
import { CalendrierSemaine } from "@/components/assistant/resultats/CalendrierSemaine";
import { ExportScenario } from "@/components/assistant/resultats/ExportScenario";
import { ListeBlocages } from "@/components/assistant/resultats/ListeBlocages";
import { ListeCours, type ActionsCours } from "@/components/assistant/resultats/ListeCours";
import { NoteFiabilite } from "@/components/assistant/resultats/NoteFiabilite";
import { OngletsScenarios } from "@/components/assistant/resultats/OngletsScenarios";
import { RecommandationProgramme } from "@/components/assistant/resultats/RecommandationProgramme";
import { ReglagesRapides } from "@/components/assistant/resultats/ReglagesRapides";

interface Props {
  requete: Requete;
  reponse: Reponse;
  // Tous les cours du référentiel : nomme les cours gardés ou écartés absents des scénarios.
  cours: CoursReferentiel[];
  estOccupe: boolean;
  onChanger: (preferences: Preferences) => void;
  onModifier: () => void;
}

const sans = (liste: string[], id: string) => liste.filter((x) => x !== id);

function actionsCours(
  preferences: Preferences,
  estOccupe: boolean,
  onChanger: Props["onChanger"],
): ActionsCours {
  const { cours_imposes, cours_exclus, nombre_cours } = preferences;
  return {
    estGarde: (id) => cours_imposes.includes(id),
    peutGarder: cours_imposes.length < nombre_cours.valeur,
    estOccupe,
    onGarder: (id) =>
      onChanger({
        ...preferences,
        cours_imposes: cours_imposes.includes(id)
          ? sans(cours_imposes, id)
          : [...cours_imposes, id],
      }),
    onEcarter: (id) =>
      onChanger({
        ...preferences,
        cours_imposes: sans(cours_imposes, id),
        cours_exclus: [...cours_exclus, id],
      }),
  };
}

export function Resultats({ requete, reponse, cours, estOccupe, onChanger, onModifier }: Props) {
  const [selection, setSelection] = useState(0);
  const onAjuster = (a: Ajustement) => onChanger(a.preferences);
  const reglages = (
    <ReglagesRapides
      preferences={requete.preferences}
      cours={cours}
      estOccupe={estOccupe}
      onChanger={onChanger}
    />
  );

  if (reponse.statut === "erreur")
    return <BanniereEchec echec={{ titre: "Calcul impossible", detail: reponse.message }} />;

  const etapesRecommandees = reponse.contexte.parcours_conseille;
  const encart = <RecommandationProgramme etapes={etapesRecommandees} />;
  // La colonne de droite n'existe que s'il y a une recommandation à y mettre.
  const grille = etapesRecommandees
    ? "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
    : "grid items-start gap-6";
  if (reponse.statut === "aucune_solution")
    return (
      <div className="space-y-6 transition-opacity aria-busy:opacity-60" aria-busy={estOccupe}>
        <BarreRecherche requete={requete} onModifier={onModifier} />
        {reglages}
        <div className={grille}>
          <AucuneSolution
            blocages={reponse.blocages}
            ajustements={reponse.ajustements}
            estOccupe={estOccupe}
            onAjuster={onAjuster}
            onModifier={onModifier}
          />
          {encart}
        </div>
      </div>
    );

  const scenario = reponse.scenarios[Math.min(selection, reponse.scenarios.length - 1)]!;
  const demandes = requete.preferences.nombre_cours.valeur;
  return (
    <div className="space-y-6 transition-opacity aria-busy:opacity-60" aria-busy={estOccupe}>
      <BarreRecherche requete={requete} onModifier={onModifier} />
      {reglages}
      {scenario.cours.length < demandes && (
        <details className="surface p-4 text-sm">
          <summary className="flex cursor-pointer items-center gap-2 text-warning-foreground">
            <AlertTriangle className="h-4 w-4" aria-hidden />
            Votre horaire permet {pluriel(scenario.cours.length, "cours", "cours")} sur les{" "}
            {demandes} demandés. Voir pourquoi
          </summary>
          <div className="mt-4">
            <ListeBlocages blocages={reponse.limites} />
          </div>
        </details>
      )}
      <OngletsScenarios
        scenarios={reponse.scenarios}
        selection={selection}
        onSelection={setSelection}
      />
      <div className={grille}>
        <section
          id="scenario-courant"
          role="tabpanel"
          aria-labelledby={`onglet-${selection}`}
          className="surface space-y-8 p-4 sm:p-6"
        >
          <h2 className="sr-only">Scénario {LETTRES[selection]}</h2>
          <CalendrierSemaine cours={scenario.cours} />
          <ListeCours
            cours={scenario.cours}
            actions={actionsCours(requete.preferences, estOccupe, onChanger)}
          />
          <ExportScenario
            scenario={scenario}
            lettre={LETTRES[selection] ?? String(selection + 1)}
            session={reponse.session}
          />
        </section>
        {encart}
      </div>
      <NoteFiabilite session={reponse.session} avertissements={reponse.avertissements} />
    </div>
  );
}
