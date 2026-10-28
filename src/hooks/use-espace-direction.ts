import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import type { Regle, RegleSaisie } from "@/domain/regles";
import {
  ajouterRegle,
  basculerRegle,
  supprimerRegle,
  type Resultat,
} from "@/lib/direction.functions";

const ERREUR_RESEAU = "Impossible de joindre le serveur.";

// Gère la liste des règles affichée : chaque action renvoie la liste à jour, enregistrée côté serveur.
export function useEspaceDirection(reglesInitiales: Regle[]) {
  const ajouter = useServerFn(ajouterRegle);
  const basculer = useServerFn(basculerRegle);
  const supprimer = useServerFn(supprimerRegle);
  const [regles, setRegles] = useState(reglesInitiales);
  const [erreur, setErreur] = useState<string | null>(null);
  const [estOccupe, setEstOccupe] = useState(false);

  async function executer(action: () => Promise<Resultat<Regle[]>>): Promise<boolean> {
    setEstOccupe(true);
    setErreur(null);
    try {
      const resultat = await action();
      if (!resultat.estReussi) {
        setErreur(resultat.message);
        return false;
      }
      setRegles(resultat.donnees);
      return true;
    } catch {
      setErreur(ERREUR_RESEAU);
      return false;
    } finally {
      setEstOccupe(false);
    }
  }

  return {
    regles,
    erreur,
    estOccupe,
    ajouter: (saisie: RegleSaisie) => executer(() => ajouter({ data: saisie })),
    basculer: (id: string) => executer(() => basculer({ data: { id } })),
    supprimer: (id: string) => executer(() => supprimer({ data: { id } })),
  };
}
