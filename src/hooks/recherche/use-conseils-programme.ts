import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useEffetAnnulable } from "@/hooks/commun/use-effet-annulable";
import type { Conseils } from "@/domain/direction/conseils";
import { obtenirConseilsProgramme } from "@/lib/fonctions/conseils.functions";

// Recommandations de la direction pour le programme de l'étudiant. Un échec ne gêne rien : la zone reste simplement absente.
export function useConseilsProgramme(programme: string) {
  const obtenir = useServerFn(obtenirConseilsProgramme);
  const [conseils, setConseils] = useState<Conseils | null>(null);

  useEffetAnnulable(
    (estActuel) => {
      setConseils(null);
      obtenir({ data: { programme } })
        .then((resultat) => estActuel() && resultat.estDisponible && setConseils(resultat.conseils))
        .catch(() => undefined);
    },
    [obtenir, programme],
  );

  return conseils;
}
