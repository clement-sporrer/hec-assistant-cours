import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useEffetAnnulable } from "@/hooks/commun/use-effet-annulable";
import { HISTORIQUE_MAX, type CoursChat, type MessageChat } from "@/domain/etudiant/chat";
import { obtenirEtatChat, poserQuestion } from "@/lib/fonctions/chat.functions";
import { ERREUR_RESEAU } from "@/lib/erreurs";

// Le chat n'existe à l'écran que si l'école l'a branché : on le demande une fois au serveur.
export function useChatDisponible(): boolean {
  const obtenir = useServerFn(obtenirEtatChat);
  const [estDisponible, setEstDisponible] = useState(false);
  useEffetAnnulable(
    (estActuel) => {
      obtenir()
        .then((etat) => estActuel() && setEstDisponible(etat.estDisponible))
        // Sans réponse, le chat reste caché : il n'est pas nécessaire au parcours.
        .catch(() => estActuel() && setEstDisponible(false));
    },
    [obtenir],
  );
  return estDisponible;
}

// L'échange en cours sur un horaire. Gardé en mémoire le temps de l'écran, jamais sur l'appareil ni au serveur.
export function useChatHoraire(session: string, cours: CoursChat[]) {
  const poser = useServerFn(poserQuestion);
  const [messages, setMessages] = useState<MessageChat[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [estOccupe, setEstOccupe] = useState(false);

  const envoyer = async (question: string) => {
    const texte = question.trim();
    if (texte === "" || estOccupe) return;
    const historique = messages.slice(-HISTORIQUE_MAX);
    setMessages((precedents) => [...precedents, { role: "user", contenu: texte }]);
    setErreur(null);
    setEstOccupe(true);
    try {
      const reponse = await poser({ data: { question: texte, historique, session, cours } });
      if (reponse.statut === "reponse")
        setMessages((precedents) => [...precedents, { role: "assistant", contenu: reponse.texte }]);
      else setErreur(reponse.message);
    } catch {
      setErreur(ERREUR_RESEAU);
    } finally {
      setEstOccupe(false);
    }
  };

  return { messages, erreur, estOccupe, envoyer };
}
