import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import type { Reponse, Requete, Scenario } from "@/domain/etudiant/recommandation";
import { ajusterGroupes } from "@/lib/fonctions/ajustement.functions";
import { ERREUR_RESEAU } from "@/lib/erreurs";

// Horaires changés à la main, par rang. Chaque changement est revalidé par le moteur ;
// une nouvelle recherche efface les ajustements, qui ne valaient que pour l'ancienne réponse.
export function useAjustementHoraire(requete: Requete, reponse: Reponse) {
  const ajuster = useServerFn(ajusterGroupes);
  const [ajustes, setAjustes] = useState<Record<number, Scenario>>({});
  const [erreur, setErreur] = useState<string | null>(null);
  const [estOccupe, setEstOccupe] = useState(false);

  useEffect(() => {
    setAjustes({});
    setErreur(null);
  }, [reponse]);

  // Remplace le groupe d'un cours ; vrai si le moteur accepte l'horaire obtenu.
  async function changerGroupe(scenario: Scenario, coursId: string, groupeId: string) {
    setEstOccupe(true);
    setErreur(null);
    const groupes = scenario.cours.map((c) => (c.id === coursId ? groupeId : c.groupe_id));
    try {
      const resultat = await ajuster({ data: { requete, rang: scenario.rang, groupes } });
      if (resultat.statut === "refuse") {
        setErreur(resultat.message);
        return false;
      }
      setAjustes((actuels) => ({ ...actuels, [scenario.rang]: resultat.scenario }));
      return true;
    } catch {
      setErreur(ERREUR_RESEAU);
      return false;
    } finally {
      setEstOccupe(false);
    }
  }

  const retablir = (rang: number) => setAjustes(({ [rang]: _retire, ...autres }) => autres);

  return {
    ajustes,
    erreur,
    estOccupe,
    changerGroupe,
    retablir,
    effacerErreur: () => setErreur(null),
  };
}
