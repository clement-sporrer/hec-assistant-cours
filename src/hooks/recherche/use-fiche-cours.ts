import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useEffetAnnulable } from "@/hooks/commun/use-effet-annulable";
import type { FicheCours } from "@/domain/fiche-cours";
import { obtenirFicheCours } from "@/lib/fonctions/cours.functions";
import { ERREUR_RESEAU } from "@/lib/erreurs";

// La fiche du cours ouvert ; chargée à l'ouverture, oubliée à la fermeture.
export function useFicheCours(code: string | null) {
  const obtenir = useServerFn(obtenirFicheCours);
  const [fiche, setFiche] = useState<FicheCours | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [estOccupe, setEstOccupe] = useState(false);

  useEffetAnnulable(
    (estActuel) => {
      setFiche(null);
      setErreur(null);
      if (!code) return;
      setEstOccupe(true);
      obtenir({ data: { code } })
        .then((resultat) => estActuel() && setFiche(resultat))
        .catch(() => estActuel() && setErreur(ERREUR_RESEAU))
        .finally(() => estActuel() && setEstOccupe(false));
    },
    [obtenir, code],
  );

  return { fiche, erreur, estOccupe };
}
