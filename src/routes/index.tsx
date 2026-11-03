import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import type { Preferences } from "@/domain/preferences";
import type { Referentiel } from "@/domain/recommandation";
import type { ChoixProgramme } from "@/domain/programmes";
import { listerProgrammes, obtenirReferentiel } from "@/lib/recommandation.functions";
import { useReferentiel } from "@/hooks/use-referentiel";
import { useRecherche } from "@/hooks/use-recherche";
import { EnTete } from "@/components/assistant/EnTete";
import { PiedDePage } from "@/components/mise-en-page/PiedDePage";
import { Attente } from "@/components/assistant/etat/Attente";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { AssistantEtapes } from "@/components/assistant/etapes/AssistantEtapes";
import { DERNIERE_ETAPE } from "@/data/etapes";
import {
  brouillonDepuis,
  parcoursAffiche,
  versProfil,
  versRequete,
  type Brouillon,
} from "@/components/assistant/etapes/brouillon";
import { useDossierAppareil } from "@/hooks/use-dossier-appareil";
import { useBilan } from "@/hooks/use-bilan";
import { usePlan } from "@/hooks/use-plan";
import { PlanDiplome } from "@/components/accueil/PlanDiplome";
import { SESSIONS_CIBLES } from "@/data/sessions";
import { Accueil } from "@/components/accueil/Accueil";
import { ActionsDossier } from "@/components/accueil/ActionsDossier";
import { Bienvenue } from "@/components/dossier/Bienvenue";
import { MonDossier } from "@/components/dossier/MonDossier";
import { Resultats } from "@/components/assistant/resultats/Resultats";
import { ECOLE } from "@/data/ecole";
import { ACCROCHE, NOM_PRODUIT } from "@/data/produit";

const TITRE = `${NOM_PRODUIT} : ${ACCROCHE.toLowerCase()}`;
const DESCRIPTION =
  "Trois questions, puis jusqu'à trois horaires sans conflit, avec la raison de chaque cours.";
const SOUS_TITRE = `Programmes de ${ECOLE.nom}`;
const CONFIRMATION_RECOMMENCER = "Effacer toutes vos réponses et recommencer ?";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async () => {
    const [referentiel, programmes] = await Promise.all([obtenirReferentiel(), listerProgrammes()]);
    return { referentiel, programmes };
  },
  component: Index,
});

function Index() {
  const { referentiel: resultat, programmes } = Route.useLoaderData();
  if (!resultat.estDisponible) {
    return (
      <div className="min-h-screen bg-muted">
        <EnTete sousTitre={SOUS_TITRE} />
        <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
          <BanniereEchec echec={{ titre: "Service non configuré", detail: resultat.raison }} />
        </main>
        <PiedDePage />
      </div>
    );
  }
  return <Assistant referentielIa={resultat.referentiel} programmes={programmes} />;
}

type Ecran = "bienvenue" | "accueil" | "dossier" | "saisie" | "resultats";
// Sans session choisie, le plan part de la première session qu'un étudiant peut viser.
const SESSION_DEPART_PAR_DEFAUT = SESSIONS_CIBLES[0]!.id;

function Assistant({
  referentielIa,
  programmes,
}: {
  referentielIa: Referentiel;
  programmes: ChoixProgramme[];
}) {
  const recherche = useRecherche();
  const { brouillon, setBrouillon, etape, setEtape, effacer, estRelu } = useDossierAppareil();
  const charge = useReferentiel(referentielIa, brouillon.programme, brouillon.annee_admission);
  // Pendant un chargement, le référentiel IA ne sert qu'aux sessions ; la liste des cours attend le bon.
  const referentiel = charge.referentiel ?? referentielIa;
  const choisi = programmes.find((p) => p.id === brouillon.programme);
  const parcoursDe = (id: string) => programmes.find((p) => p.id === id)?.parcours ?? [];
  const parcoursProposes = choisi?.parcours ?? [];
  const profil = versProfil(brouillon, parcoursProposes);
  const bilan = useBilan(profil);
  const [ecran, setEcran] = useState<Ecran | null>(null);
  const [estEteInclus, setEstEteInclus] = useState(false);
  const plan = usePlan(
    profil && ecran === "accueil"
      ? {
          profil,
          preferences: brouillon.preferences,
          session_depart: brouillon.session_cible ?? SESSION_DEPART_PAR_DEFAUT,
          est_ete_inclus: estEteInclus,
        }
      : null,
  );

  // Dossier relu sur l'appareil : complet, on ouvre le bilan ; sinon, le formulaire.
  useEffect(() => {
    if (estRelu && ecran === null) setEcran(profil ? "accueil" : "bienvenue");
  }, [estRelu, ecran, profil]);

  const soumettre = () => {
    const requete = versRequete(brouillon, parcoursProposes);
    if (!requete) return setEtape(0);
    setEcran("resultats");
    // Une nouvelle demande du formulaire ne réaffiche pas l'ancienne réponse pendant le calcul.
    recherche.reinitialiser();
    void recherche.lancer(requete);
  };
  // Change la demande depuis les résultats : le formulaire garde la même version, rien n'est perdu.
  const changer = (preferences: Preferences) => {
    if (!recherche.requete) return;
    const requete = { ...recherche.requete, preferences };
    setBrouillon(brouillonDepuis(requete));
    void recherche.lancer(requete);
  };
  const modifier = () => {
    if (recherche.requete) setBrouillon(brouillonDepuis(recherche.requete));
    // Le dossier change rarement : on rouvre la dernière étape, les autres restent à un clic.
    setEtape(DERNIERE_ETAPE);
    setEcran("saisie");
  };
  const ouvrirSaisie = (etapeVoulue: number) => {
    setEtape(etapeVoulue);
    setEcran("saisie");
  };
  const recommencer = () => {
    if (!window.confirm(CONFIRMATION_RECOMMENCER)) return;
    recherche.reinitialiser();
    effacer();
    setEcran("bienvenue");
  };
  const importer = (dossier: Brouillon) => {
    recherche.reinitialiser();
    setBrouillon(dossier);
    setEcran(versProfil(dossier, parcoursDe(dossier.programme)) ? "accueil" : "dossier");
  };
  // Mises à jour fonctionnelles : une réponse asynchrone (relevé) n'écrase pas une saisie faite entre-temps.
  const set = (b: Partial<Brouillon>) => setBrouillon((precedent) => ({ ...precedent, ...b }));
  const ajouterCoursFaits = (ids: string[]) =>
    setBrouillon((precedent) => ({
      ...precedent,
      cours_reussis: [...new Set([...precedent.cours_reussis, ...ids])],
    }));
  const champsDuDossier = {
    programmes,
    referentiel,
    estReferentielPret: charge.referentiel !== null,
    brouillon,
    set,
    ajouterCoursFaits,
  };
  // Changer d'écran ou d'étape ramène en haut : on lit une nouvelle page depuis son début.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [etape, ecran]);

  const aCommence = recherche.requete !== null || profil !== null;

  return (
    <div className="min-h-screen bg-muted">
      <EnTete
        sousTitre={SOUS_TITRE}
        onRecommencer={aCommence && ecran !== "bienvenue" ? recommencer : undefined}
        onAccueil={
          profil && ecran !== "accueil" && ecran !== "bienvenue"
            ? () => setEcran("accueil")
            : undefined
        }
      />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        {ecran === null && <Attente message="Lecture de votre dossier…" />}

        {ecran === "accueil" && profil && (
          <Accueil
            titreProgramme={choisi?.titre ?? brouillon.programme}
            parcours={parcoursAffiche(brouillon)}
            bilan={bilan.bilan}
            erreur={bilan.erreur}
            plan={plan.plan}
            sessionAPreparer={brouillon.session_cible ?? SESSION_DEPART_PAR_DEFAUT}
            onPreparer={() => {
              // Le bouton nomme la session : elle arrive déjà choisie.
              if (!brouillon.session_cible) set({ session_cible: SESSION_DEPART_PAR_DEFAUT });
              ouvrirSaisie(0);
            }}
            onModifierDossier={() => setEcran("dossier")}
            planification={
              <PlanDiplome
                plan={plan.plan}
                erreur={plan.erreur}
                estOccupe={plan.estOccupe}
                estEteInclus={estEteInclus}
                onEteInclus={setEstEteInclus}
              />
            }
          />
        )}

        {ecran === "bienvenue" && (
          <Bienvenue
            {...champsDuDossier}
            onTerminer={() => setEcran("accueil")}
            importer={
              <ActionsDossier
                brouillon={brouillon}
                onImporter={importer}
                onEffacer={recommencer}
                estImportSeul
              />
            }
          />
        )}

        {ecran === "dossier" && (
          <MonDossier
            {...champsDuDossier}
            onRetour={() => setEcran("accueil")}
            actions={
              <ActionsDossier brouillon={brouillon} onImporter={importer} onEffacer={recommencer} />
            }
          />
        )}

        {ecran === "saisie" && (
          <div className="space-y-8">
            {charge.erreur && (
              <BanniereEchec
                echec={{ titre: "Cours du programme indisponibles", detail: charge.erreur }}
              />
            )}
            {charge.referentiel === null && !charge.erreur && (
              <Attente message="Chargement des cours du programme…" />
            )}
            {charge.referentiel !== null && (
              <AssistantEtapes
                referentiel={referentiel}
                brouillon={brouillon}
                onBrouillon={setBrouillon}
                etape={etape}
                onEtape={setEtape}
                onSoumettre={soumettre}
                estOccupe={recherche.estOccupe}
              />
            )}
          </div>
        )}

        {ecran === "resultats" && (
          <div className="space-y-6">
            {recherche.echec && (
              <BanniereEchec
                echec={recherche.echec}
                onReessayer={() => void recherche.lancer(recherche.requete!)}
              />
            )}
            {recherche.estOccupe && !recherche.reponse && <Attente />}
            {recherche.reponse && recherche.requete && (
              <Resultats
                requete={recherche.requete}
                reponse={recherche.reponse}
                cours={referentiel.cours}
                estOccupe={recherche.estOccupe}
                onChanger={changer}
                onModifier={modifier}
              />
            )}
          </div>
        )}
      </main>
      <PiedDePage />
    </div>
  );
}
