import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import type { Reponse, Requete } from "@/domain/recommandation";
import type { Echec } from "@/components/assistant/etat/BanniereEchec";
import { obtenirScenarios } from "@/lib/recommandation.functions";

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
      setReponse(await calculer({ data: nouvelle }));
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
