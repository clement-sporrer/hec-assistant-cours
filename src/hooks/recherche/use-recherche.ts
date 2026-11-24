import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import type { Reponse, Requete } from "@/domain/etudiant/recommandation";
import type { Echec } from "@/lib/erreurs";
import { obtenirScenarios } from "@/lib/fonctions/recommandation.functions";
import {
  dureeDepuisArriveeBienvenue,
  effacerArriveeBienvenue,
} from "@/lib/interaction/mesure-premier-horaire";

const ECHEC_CONNEXION: Echec = {
  titre: "Problème de connexion",
  detail: "Impossible de joindre le serveur. Vérifiez votre connexion internet.",
};

// Envoie une requête au moteur et garde la dernière requête, sa réponse et l'éventuel échec réseau.
export function useRecherche() {
  const calculer = useServerFn(obtenirScenarios);
  const [requete, setRequete] = useState<Requete | null>(null);
  const [reponse, setReponse] = useState<Reponse | null>(null);
  const [echec, setEchec] = useState<Echec | null>(null);
  const [estOccupe, setEstOccupe] = useState(false);

  async function lancer(nouvelle: Requete) {
    setRequete(nouvelle);
    setEchec(null);
    setEstOccupe(true);
    try {
      // Mesure anonyme « arrivée (bienvenue) → premier horaire » : absente pour un étudiant revenu avec un
      // dossier déjà enregistré, et jamais renvoyée une fois la première recherche réussie de l'onglet.
      const duree_premier_horaire_s = dureeDepuisArriveeBienvenue();
      const reponse = await calculer({ data: { ...nouvelle, duree_premier_horaire_s } });
      setReponse(reponse);
      if (reponse.statut !== "erreur") effacerArriveeBienvenue();
    } catch {
      setEchec(ECHEC_CONNEXION);
    } finally {
      setEstOccupe(false);
    }
  }

  function reinitialiser() {
    setRequete(null);
    setReponse(null);
    setEchec(null);
  }

  return { requete, reponse, echec, estOccupe, lancer, reinitialiser };
}
