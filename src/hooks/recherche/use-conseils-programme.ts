import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import type { Conseils } from "@/domain/direction/conseils";
import { obtenirConseilsProgramme } from "@/lib/fonctions/conseils.functions";

// Recommandations de la direction pour le programme de l'étudiant. Un échec ne gêne rien : la zone reste simplement absente.
export function useConseilsProgramme(programme: string) {
  const obtenir = useServerFn(obtenirConseilsProgramme);
  const [conseils, setConseils] = useState<Conseils | null>(null);

  useEffect(() => {
    let estActuel = true;
    setConseils(null);
    obtenir({ data: { programme } })
      .then((resultat) => estActuel && resultat.estDisponible && setConseils(resultat.conseils))
      .catch(() => undefined);
    return () => {
      estActuel = false;
    };
  }, [obtenir, programme]);

  return conseils;
}
