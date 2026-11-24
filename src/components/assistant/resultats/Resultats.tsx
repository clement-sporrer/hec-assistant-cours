import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import type { Preferences } from "@/domain/etudiant/preferences";
import type {
  Ajustement,
  CoursPropose,
  CoursReferentiel,
  Reponse,
  Requete,
} from "@/domain/etudiant/recommandation";
import { LETTRES, pluriel } from "@/lib/affichage/scenario-affichage";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { AucuneSolution } from "@/components/assistant/resultats/echec/AucuneSolution";
import { AutresCours } from "@/components/assistant/resultats/AutresCours";
import { BarreRecherche } from "@/components/assistant/resultats/BarreRecherche";
import {
  CalendrierSemaine,
  LegendeSemaine,
} from "@/components/assistant/resultats/calendrier/CalendrierSemaine";
import { ChatHoraire } from "@/components/assistant/chat/ChatHoraire";
import { Partager } from "@/components/assistant/partage/Partager";
import { ExportScenario } from "@/components/assistant/resultats/scenarios/ExportScenario";
import { FicheCours } from "@/components/assistant/resultats/calendrier/FicheCours";
import { useAjustementHoraire } from "@/hooks/recherche/use-ajustement-horaire";
import { useChatDisponible } from "@/hooks/recherche/use-chat-horaire";
import { useGlissement } from "@/hooks/interface/use-glissement";
import { useImpression } from "@/hooks/partage/use-impression";
import { ImpressionHoraire } from "@/components/assistant/impression/ImpressionHoraire";
import { GarderScenario } from "@/components/assistant/resultats/scenarios/GarderScenario";
import { ListeBlocages } from "@/components/assistant/resultats/echec/ListeBlocages";
import {
  ListeCours,
  type ActionsCours,
} from "@/components/assistant/resultats/scenarios/ListeCours";
import { NoteFiabilite } from "@/components/assistant/resultats/scenarios/NoteFiabilite";
import { ProgressionBlocs } from "@/components/assistant/resultats/scenarios/ProgressionBlocs";
import { OngletsScenarios } from "@/components/assistant/resultats/scenarios/OngletsScenarios";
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
  // Nom du programme, en tête de l'horaire imprimé.
  titreProgramme: string;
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

export function Resultats({
  requete,
  reponse,
  cours,
  estOccupe,
  onChanger,
  onModifier,
  titreProgramme,
}: Props) {
  const [selection, setSelection] = useState(0);
  const [idCoursOuvert, setIdCoursOuvert] = useState<string | null>(null);
  const ajustement = useAjustementHoraire(requete, reponse);
  // L'horaire affiché (ajusté s'il l'a été), connu avant les retours anticipés : l'impression en dépend.
  const scenarios =
    reponse.statut === "scenarios_disponibles"
      ? reponse.scenarios.map((s) => ajustement.ajustes[s.rang] ?? s)
      : [];
  const indice = Math.min(selection, Math.max(scenarios.length - 1, 0));
  const scenario = scenarios[indice];
  const impression = useImpression(scenario?.cours.map((c) => c.code) ?? []);
  const glissement = useGlissement(indice, scenarios.length, setSelection);
  const estChatDisponible = useChatDisponible();
  const ouvrir = (c: CoursPropose) => {
    ajustement.effacerErreur();
    setIdCoursOuvert(c.id);
  };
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

  const { parcours_conseille, blocs, est_credits_presumes } = reponse.contexte;
  // La colonne de droite n'existe que s'il y a une progression ou une recommandation à y mettre.
  const grille =
    parcours_conseille || blocs.length > 0
      ? "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
      : "grid items-start gap-6";
  const encart = (prevus?: Record<string, number>, lettre?: string) => (
    <div className="space-y-6">
      <ProgressionBlocs
        blocs={blocs}
        prevus={prevus}
        lettre={lettre}
        estCreditsPresumes={est_credits_presumes}
      />
      <RecommandationProgramme etapes={parcours_conseille} />
    </div>
  );
  if (reponse.statut === "aucune_solution")
    return (
      <div className="space-y-6 transition-opacity aria-busy:opacity-60" aria-busy={estOccupe}>
        <BarreRecherche requete={requete} onModifier={onModifier} reglages={reglages} />
        <div className={grille}>
          <AucuneSolution
            blocages={reponse.blocages}
            ajustements={reponse.ajustements}
            estOccupe={estOccupe}
            onAjuster={onAjuster}
            onModifier={onModifier}
          />
          {encart()}
        </div>
      </div>
    );

  if (!scenario) return null;
  const estAjuste = ajustement.ajustes[scenario.rang] !== undefined;
  const coursOuvert = scenario.cours.find((c) => c.id === idCoursOuvert) ?? null;
  const lettre = LETTRES[indice] ?? String(indice + 1);
  const actions = actionsCours(requete.preferences, estOccupe, onChanger);
  const demandes = requete.preferences.nombre_cours.valeur;
  return (
    <>
      <div
        className="space-y-6 transition-opacity aria-busy:opacity-60 print:hidden"
        aria-busy={estOccupe}
      >
        <BarreRecherche requete={requete} onModifier={onModifier} reglages={reglages} />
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
        <OngletsScenarios scenarios={scenarios} selection={selection} onSelection={setSelection} />
        <div className={grille}>
          <section
            id="scenario-courant"
            role="tabpanel"
            aria-labelledby={`onglet-${selection}`}
            className="entree space-y-8"
          >
            <h2 className="sr-only">Horaire {LETTRES[selection]}</h2>
            {/* La clé rejoue la pose des blocs à chaque horaire : on voit la semaine changer. */}
            <div key={scenario.rang} className="touch-pan-y space-y-3" {...glissement}>
              <CalendrierSemaine
                cours={scenario.cours}
                plages={requete.preferences.plages_interdites}
                onOuvrir={ouvrir}
              />
              <LegendeSemaine
                cours={scenario.cours}
                plages={requete.preferences.plages_interdites}
              />
            </div>
            <ListeCours cours={scenario.cours} onOuvrir={ouvrir} actions={actions} />
            <AutresCours
              cours={reponse.autres_cours}
              peutPrendre={actions.peutGarder}
              estOccupe={estOccupe}
              onPrendre={actions.onGarder}
            />
            {estAjuste && (
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground print:hidden">
                Horaire {lettre} changé à la main.
                <button
                  type="button"
                  className="font-semibold text-primary underline"
                  onClick={() => ajustement.retablir(scenario.rang)}
                >
                  Revenir à l'horaire proposé
                </button>
              </p>
            )}
            <div className="flex flex-wrap items-start gap-2 border-t border-border pt-6">
              <Partager
                scenario={scenario}
                libelleSession={reponse.session.libelle.toLowerCase()}
                lien={typeof window === "undefined" ? "" : window.location.origin}
              />
              {estChatDisponible && (
                <ChatHoraire
                  key={scenario.rang}
                  session={reponse.session.libelle}
                  lettre={lettre}
                  cours={scenario.cours}
                />
              )}
              <ExportScenario
                scenario={scenario}
                lettre={lettre}
                session={reponse.session}
                estImpressionPrete={!impression.estEnPreparation}
                onImprimer={impression.imprimer}
              />
            </div>
            <GarderScenario
              key={JSON.stringify(requete)}
              programme={requete.profil.programme}
              sessionCible={requete.session_cible}
              rang={scenario.rang}
              lettre={lettre}
              resume={[
                pluriel(scenario.cours.length, "cours", "cours"),
                ...(scenario.credits_total === null
                  ? []
                  : [pluriel(scenario.credits_total, "crédit")]),
              ].join(" · ")}
            />
          </section>
          {encart(scenario.credits_par_bloc, lettre)}
        </div>
        <NoteFiabilite session={reponse.session} avertissements={reponse.avertissements} />
        <FicheCours
          cours={coursOuvert}
          onFermer={() => setIdCoursOuvert(null)}
          estOccupe={ajustement.estOccupe}
          erreurAjustement={ajustement.erreur}
          onChoisirGroupe={(groupeId) => {
            if (!coursOuvert) return;
            void ajustement
              .changerGroupe(scenario, coursOuvert.id, groupeId)
              .then((estAccepte) => estAccepte && setIdCoursOuvert(null));
          }}
        />
      </div>
      {impression.mode && (
        <ImpressionHoraire
          scenario={scenario}
          lettre={lettre}
          session={reponse.session}
          titreProgramme={titreProgramme}
          mode={impression.mode}
          fiches={impression.fiches}
        />
      )}
    </>
  );
}
