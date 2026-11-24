import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import type { RemplissageEcole, RemplissageSession } from "@/domain/direction/remplissage";
import { obtenirRemplissage, obtenirRemplissageEcole } from "@/lib/fonctions/remplissage.functions";
import { useActionDirection } from "@/hooks/direction/use-action-direction";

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

// Inscriptions réelles de toute l'école pour la session choisie.
export function useRemplissageEcole(sessionId: string) {
  const obtenir = useServerFn(obtenirRemplissageEcole);
  const [remplissage, setRemplissage] = useState<RemplissageEcole | null>(null);
  const { erreur, estOccupe, executer } = useActionDirection();

  useEffect(() => {
    let estActuel = true;
    void executer(
      () => obtenir({ data: { session_id: sessionId } }),
      (donnees) => estActuel && setRemplissage(donnees),
    );
    return () => {
      estActuel = false;
    };
  }, [obtenir, executer, sessionId]);

  return { remplissage, erreur, estOccupe };
}
