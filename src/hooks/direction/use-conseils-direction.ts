import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useEffetAnnulable } from "@/hooks/commun/use-effet-annulable";
import type { Conseils, ConseilsSaisie } from "@/domain/direction/conseils";
import {
  enregistrerConseils,
  obtenirConseilsDirection,
  retirerConseilsProgramme,
  type ConseilsDirection,
} from "@/lib/fonctions/conseils.functions";
import { useActionDirection } from "@/hooks/direction/use-action-direction";

// Recommandations du programme choisi : chargées à chaque changement de programme, enregistrées ou retirées d'un coup.
export function useConseilsDirection(portee: string) {
  const obtenir = useServerFn(obtenirConseilsDirection);
  const enregistrer = useServerFn(enregistrerConseils);
  const retirer = useServerFn(retirerConseilsProgramme);
  const [etat, setEtat] = useState<{ portee: string; donnees: ConseilsDirection } | null>(null);
  const { erreur, estOccupe, executer } = useActionDirection();

  useEffetAnnulable(
    (estActuel) => {
      void executer(
        () => obtenir({ data: { programme: portee } }),
        (donnees) => estActuel() && setEtat({ portee, donnees }),
      );
    },
    [obtenir, executer, portee],
  );

  const donnees = etat?.portee === portee ? etat.donnees : null;
  const remplacer = (conseils: Conseils | null) =>
    setEtat((precedent) => ({
      portee,
      donnees: { estEnMemoire: precedent?.donnees.estEnMemoire ?? false, conseils },
    }));

  return {
    conseils: donnees?.conseils ?? null,
    estEnMemoire: donnees?.estEnMemoire ?? false,
    estCharge: donnees !== null,
    erreur,
    estOccupe,
    enregistrer: (saisie: ConseilsSaisie) =>
      executer(() => enregistrer({ data: saisie }), remplacer),
    retirer: () =>
      executer(
        () => retirer({ data: { programme: portee } }),
        () => remplacer(null),
      ),
  };
}
