import { useCallback, useState } from "react";
import type { Resultat } from "@/lib/direction.functions";
import { ERREUR_RESEAU } from "@/lib/erreurs";

// État commun aux actions de l'espace direction : une action à la fois, son erreur, et la suite en cas de réussite.
export function useActionDirection() {
  const [erreur, setErreur] = useState<string | null>(null);
  const [estOccupe, setEstOccupe] = useState(false);

  // Stable d'un rendu à l'autre : un effet peut l'appeler sans se relancer.
  const executer = useCallback(async function executer<T>(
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
  }, []);

  return { erreur, setErreur, estOccupe, executer };
}
