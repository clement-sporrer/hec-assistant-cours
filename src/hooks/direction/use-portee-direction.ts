import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useEffetAnnulable } from "@/hooks/commun/use-effet-annulable";
import { PORTEE_IA } from "@/domain/direction/regles";
import { useProgrammeDirection } from "@/hooks/direction/use-programme-direction";
import { obtenirPorteeDirection, type PorteeDirection } from "@/lib/fonctions/direction.functions";
import { ERREUR_RESEAU } from "@/lib/erreurs";

// Programme dont la direction gère les règles : les programmes IA viennent avec la page, un autre est demandé une fois.
export function usePorteeDirection(porteeIa: PorteeDirection) {
  const obtenir = useServerFn(obtenirPorteeDirection);
  const { programme, setProgramme, portee } = useProgrammeDirection();
  const [chargees, setChargees] = useState<Record<string, PorteeDirection>>({});
  const [erreur, setErreur] = useState<string | null>(null);
  const donnees = portee === PORTEE_IA ? porteeIa : (chargees[portee] ?? null);

  useEffetAnnulable(
    (estActuel) => {
      if (portee === PORTEE_IA || chargees[portee]) return;
      setErreur(null);
      obtenir({ data: { programme: portee } })
        .then((resultat) => {
          if (!estActuel()) return;
          if (resultat.estReussi) setChargees((c) => ({ ...c, [portee]: resultat.donnees }));
          else setErreur(resultat.message);
        })
        .catch(() => estActuel() && setErreur(ERREUR_RESEAU));
    },
    [obtenir, portee, chargees],
  );

  return { programme, setProgramme, portee, donnees, erreur };
}
