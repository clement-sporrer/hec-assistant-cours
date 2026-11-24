import { lazy, Suspense, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import type { Preferences } from "@/domain/etudiant/preferences";
import type { Referentiel } from "@/domain/etudiant/recommandation";
import type { ChoixProgramme } from "@/domain/programmes";
import { listerProgrammes, obtenirReferentiel } from "@/lib/fonctions/recommandation.functions";
import { useReferentiel } from "@/hooks/recherche/use-referentiel";
import { useRecherche } from "@/hooks/recherche/use-recherche";
import { EnTete } from "@/components/assistant/EnTete";
import { NavigationEtudiant } from "@/components/mise-en-page/NavigationEtudiant";
import { PiedDePage } from "@/components/mise-en-page/PiedDePage";
import { SqueletteResultats } from "@/components/mise-en-page/Squelette";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { PreparerSession } from "@/components/assistant/etapes/PreparerSession";
import {
  brouillonDepuis,
  parcoursAffiche,
  versProfil,
  versRequete,
  type Brouillon,
} from "@/lib/fichiers/brouillon";
import { useDossierAppareil } from "@/hooks/dossier/use-dossier-appareil";
import { useFocusTitre } from "@/hooks/interface/use-focus-titre";
import { useCompteProfil } from "@/hooks/dossier/use-compte-profil";
import { useBilan } from "@/hooks/recherche/use-bilan";
import { SESSIONS_CIBLES } from "@/data/sessions";
import { Accueil } from "@/components/accueil/Accueil";
import { ActionsDossier } from "@/components/dossier/ActionsDossier";
import { Bienvenue } from "@/components/dossier/Bienvenue";
import { MonDossier } from "@/components/dossier/MonDossier";
import { ACCROCHE, NOM_PRODUIT } from "@/data/produit";

// L'écran des horaires (calendrier, fiches, partage, impression) ne se charge qu'après une première recherche :
// l'arrivée sur le site n'en paie pas le poids.
const Resultats = lazy(() =>
  import("@/components/assistant/resultats/Resultats").then((module) => ({
    default: module.Resultats,
  })),
);

const TITRE = `${NOM_PRODUIT} : ${ACCROCHE.toLowerCase()}`;
const DESCRIPTION =
  "Trois questions, puis jusqu'à trois horaires sans conflit, avec la raison de chaque cours.";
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
      <div className="min-h-screen bg-background">
        <EnTete sousTitre={ACCROCHE} />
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
// Sans session choisie, « Préparer » propose la première session qu'un étudiant peut viser.
const SESSION_DEPART_PAR_DEFAUT = SESSIONS_CIBLES[0]!.id;

function Assistant({
  referentielIa,
  programmes,
}: {
  referentielIa: Referentiel;
  programmes: ChoixProgramme[];
}) {
  const recherche = useRecherche();
  const compterProfil = useCompteProfil();
  const { brouillon, setBrouillon, effacer, estRelu } = useDossierAppareil();
  const charge = useReferentiel(referentielIa, brouillon.programme, brouillon.annee_admission);
  // Pendant un chargement, le référentiel IA ne sert qu'aux sessions ; la liste des cours attend le bon.
  const referentiel = charge.referentiel ?? referentielIa;
  const choisi = programmes.find((p) => p.id === brouillon.programme);
  const parcoursDe = (id: string) => programmes.find((p) => p.id === id)?.parcours ?? [];
  const parcoursProposes = choisi?.parcours ?? [];
  const profil = versProfil(brouillon, parcoursProposes);
  const bilan = useBilan(profil);
  const [ecran, setEcran] = useState<Ecran | null>(null);

  // Dossier relu sur l'appareil : complet, on ouvre le bilan ; sinon, le formulaire.
  useEffect(() => {
    if (estRelu && ecran === null) setEcran(profil ? "accueil" : "bienvenue");
  }, [estRelu, ecran, profil]);

  const soumettre = () => {
    const requete = versRequete(brouillon, parcoursProposes);
    if (!requete) return setEcran("dossier");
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
    setEcran("saisie");
  };
  const ouvrirSaisie = () => setEcran("saisie");
  // Le bouton nomme la session : elle arrive déjà choisie.
  const ouvrirPreparation = () => {
    if (!brouillon.session_cible) set({ session_cible: SESSION_DEPART_PAR_DEFAUT });
    ouvrirSaisie();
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
  }, [ecran]);
  const principal = useFocusTitre<HTMLElement>(ecran);

  return (
    <div className="min-h-screen bg-background">
      <EnTete
        sousTitre={ACCROCHE}
        navigation={
          profil &&
          ecran !== "bienvenue" && (
            <NavigationEtudiant
              actif={ecran}
              estResultatsDisponibles={recherche.requete !== null}
              onAller={(lieu) => (lieu === "saisie" ? ouvrirPreparation() : setEcran(lieu))}
            />
          )
        }
      />
      <main ref={principal} className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 sm:pt-10 md:pb-10">
        {ecran === null && <SqueletteResultats message="Lecture de votre dossier…" />}

        {ecran === "accueil" && profil && (
          <Accueil
            programme={brouillon.programme}
            titreProgramme={choisi?.titre ?? brouillon.programme}
            parcours={parcoursAffiche(brouillon)}
            bilan={bilan.bilan}
            erreur={bilan.erreur}
            sessionAPreparer={brouillon.session_cible ?? SESSION_DEPART_PAR_DEFAUT}
            onPreparer={ouvrirPreparation}
            onModifierDossier={() => setEcran("dossier")}
          />
        )}

        {ecran === "bienvenue" && (
          <Bienvenue
            {...champsDuDossier}
            onTerminer={() => {
              compterProfil(brouillon.programme);
              setEcran("accueil");
            }}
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
              <SqueletteResultats message="Chargement des cours du programme…" />
            )}
            {charge.referentiel !== null && (
              <PreparerSession
                referentiel={referentiel}
                brouillon={brouillon}
                onBrouillon={setBrouillon}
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
            {recherche.estOccupe && !recherche.reponse && <SqueletteResultats />}
            {recherche.reponse && recherche.requete && (
              <Suspense fallback={<SqueletteResultats />}>
                <Resultats
                  requete={recherche.requete}
                  reponse={recherche.reponse}
                  cours={referentiel.cours}
                  estOccupe={recherche.estOccupe}
                  onChanger={changer}
                  onModifier={modifier}
                  titreProgramme={choisi?.titre ?? brouillon.programme}
                />
              </Suspense>
            )}
          </div>
        )}
      </main>
      <PiedDePage />
    </div>
  );
}
