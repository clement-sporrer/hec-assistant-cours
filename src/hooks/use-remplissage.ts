import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import type { RemplissageSession } from "@/domain/remplissage";
import { obtenirRemplissage } from "@/lib/remplissage.functions";
import { useActionDirection } from "@/hooks/use-action-direction";

// Inscriptions réelles du programme et de la session choisis, rechargées à chaque changement.
export function useRemplissage(programme: string, sessionId: string) {
  const obtenir = useServerFn(obtenirRemplissage);
  const [remplissage, setRemplissage] = useState<RemplissageSession | null>(null);
  const { erreur, estOccupe, executer } = useActionDirection();

  useEffect(() => {
    let estActuel = true;
    void executer(
      () => obtenir({ data: { programme, session_id: sessionId } }),
      (donnees) => estActuel && setRemplissage(donnees),
    );
    return () => {
      estActuel = false;
    };
  }, [obtenir, executer, programme, sessionId]);

  return { remplissage, erreur, estOccupe };
}
