import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import type { Preferences } from "@/domain/preferences";
import type { Referentiel } from "@/domain/recommandation";
import { obtenirReferentiel } from "@/lib/recommandation.functions";
import { useRecherche } from "@/hooks/use-recherche";
import { EnTete } from "@/components/assistant/EnTete";
import { Attente } from "@/components/assistant/etat/Attente";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { AssistantEtapes } from "@/components/assistant/etapes/AssistantEtapes";
import { DERNIERE_ETAPE } from "@/data/etapes";
import { brouillonDepuis, versRequete } from "@/components/assistant/etapes/brouillon";
import { useBrouillonOnglet } from "@/hooks/use-brouillon-onglet";
import { Resultats } from "@/components/assistant/resultats/Resultats";

const TITRE = "Choix de cours en intelligence d'affaires";
const DESCRIPTION =
  "Trois questions, puis jusqu'à trois horaires sans conflit, avec la raison de chaque cours.";
const SOUS_TITRE = "M. Sc., D.E.S.S. et microprogramme en intelligence d'affaires";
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
  loader: () => obtenirReferentiel(),
  component: Index,
});

function Index() {
  const resultat = Route.useLoaderData();
  if (!resultat.estDisponible) {
    return (
      <div className="min-h-screen bg-muted">
        <EnTete sousTitre={SOUS_TITRE} />
        <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
          <BanniereEchec echec={{ titre: "Service non configuré", detail: resultat.raison }} />
        </main>
      </div>
    );
  }
  return <Assistant referentiel={resultat.referentiel} />;
}

function Assistant({ referentiel }: { referentiel: Referentiel }) {
  const recherche = useRecherche();
  const { brouillon, setBrouillon, etape, setEtape, effacer } = useBrouillonOnglet();
  const [estEnSaisie, setEstEnSaisie] = useState(true);

  const soumettre = () => {
    const requete = versRequete(brouillon);
    if (!requete) return setEtape(0);
    setEstEnSaisie(false);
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
    setEstEnSaisie(true);
  };
  const recommencer = () => {
    if (!window.confirm(CONFIRMATION_RECOMMENCER)) return;
    recherche.reinitialiser();
    effacer();
    setEstEnSaisie(true);
  };
  // Changer d'écran ou d'étape ramène en haut : on lit une nouvelle page depuis son début.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [etape, estEnSaisie]);

  const aCommence = recherche.requete !== null || brouillon.session_cible !== null;

  return (
    <div className="min-h-screen bg-muted">
      <EnTete sousTitre={SOUS_TITRE} onRecommencer={aCommence ? recommencer : undefined} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        {estEnSaisie && (
          <div className="space-y-8">
            {etape === 0 && recherche.requete === null && (
              <div className="mx-auto max-w-3xl">
                <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">
                  Votre horaire de la prochaine session
                </h1>
                <p className="mt-2 text-lg text-muted-foreground">{DESCRIPTION}</p>
              </div>
            )}
            <AssistantEtapes
              referentiel={referentiel}
              brouillon={brouillon}
              onBrouillon={setBrouillon}
              etape={etape}
              onEtape={setEtape}
              onSoumettre={soumettre}
              estOccupe={recherche.estOccupe}
            />
          </div>
        )}

        {!estEnSaisie && (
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
    </div>
  );
}
