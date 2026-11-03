import { useState } from "react";
import type { Resultat } from "@/lib/direction.functions";

export const ERREUR_RESEAU = "Impossible de joindre le serveur.";

// État commun aux actions de l'espace direction : une action à la fois, son erreur, et la suite en cas de réussite.
export function useActionDirection() {
  const [erreur, setErreur] = useState<string | null>(null);
  const [estOccupe, setEstOccupe] = useState(false);

  async function executer<T>(
    action: () => Promise<Resultat<T>>,
    suite: (donnees: T) => void,
  ): Promise<boolean> {
    setEstOccupe(true);
    setErreur(null);
    try {
      const resultat = await action();
      if (!resultat.estReussi) {
        setErreur(resultat.message);
        return false;
      }
      suite(resultat.donnees);
      return true;
    } catch {
      setErreur(ERREUR_RESEAU);
      return false;
    } finally {
      setEstOccupe(false);
    }
  }

  return { erreur, setErreur, estOccupe, executer };
}
