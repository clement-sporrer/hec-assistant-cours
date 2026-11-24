import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useEffetAnnulable } from "@/hooks/commun/use-effet-annulable";
import type { FicheCours } from "@/domain/fiche-cours";
import { obtenirFicheCours } from "@/lib/fonctions/cours.functions";

// Les fiches de plusieurs cours, chargées seulement quand on en a besoin (impression avec descriptions).
// Une fiche introuvable ou en échec vaut null : l'impression le dit au lieu d'attendre.
export function useFichesCours(codes: string[], estActif: boolean) {
  const obtenir = useServerFn(obtenirFicheCours);
  const [fiches, setFiches] = useState<Record<string, FicheCours | null> | null>(null);
  const cle = codes.join("|");

  useEffetAnnulable(
    (estActuel) => {
      setFiches(null);
      if (!estActif) return;
      const liste = cle.split("|").filter(Boolean);
      void Promise.all(
        liste.map((code) =>
          obtenir({ data: { code } })
            .then((fiche): [string, FicheCours | null] => [code, fiche])
            .catch((): [string, FicheCours | null] => [code, null]),
        ),
      ).then((paires) => estActuel() && setFiches(Object.fromEntries(paires)));
    },
    [obtenir, cle, estActif],
  );

  return fiches;
}
