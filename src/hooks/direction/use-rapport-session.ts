import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useEffetAnnulable } from "@/hooks/commun/use-effet-annulable";
import type { RapportSession } from "@/domain/direction/statistiques";
import { obtenirRapportSession } from "@/lib/fonctions/direction.functions";
import { SESSIONS_CIBLES } from "@/data/sessions";
import { ERREUR_RESEAU } from "@/lib/erreurs";

// Rapport du programme et de la session choisis, rechargé à chaque changement.
export function useRapportSession(programme: string) {
  const obtenir = useServerFn(obtenirRapportSession);
  const [session, setSession] = useState<string>(SESSIONS_CIBLES[0]?.id ?? "");
  const [rapport, setRapport] = useState<RapportSession | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [estOccupe, setEstOccupe] = useState(true);

  useEffetAnnulable(
    (estActuel) => {
      setEstOccupe(true);
      setErreur(null);
      obtenir({ data: { session_id: session, programme } })
        .then((resultat) => {
          if (!estActuel()) return;
          if (resultat.estReussi) setRapport(resultat.donnees);
          else setErreur(resultat.message);
        })
        .catch(() => estActuel() && setErreur(ERREUR_RESEAU))
        .finally(() => estActuel() && setEstOccupe(false));
    },
    [obtenir, session, programme],
  );

  return { session, setSession, rapport, erreur, estOccupe };
}
