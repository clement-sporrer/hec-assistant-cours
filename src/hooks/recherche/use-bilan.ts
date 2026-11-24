import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useEffetAnnulable } from "@/hooks/commun/use-effet-annulable";
import type { BilanProgramme } from "@/domain/etudiant/bilan";
import type { Profil } from "@/domain/etudiant/profil";
import { obtenirBilan } from "@/lib/fonctions/recommandation.functions";
import { ERREUR_RESEAU } from "@/lib/erreurs";

// Bilan du dossier, recalculé quand le profil change.
export function useBilan(profil: Profil | null) {
  const obtenir = useServerFn(obtenirBilan);
  const [bilan, setBilan] = useState<BilanProgramme | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const cle = profil ? JSON.stringify(profil) : null;

  useEffetAnnulable(
    (estActuel) => {
      if (!cle) return;
      setErreur(null);
      obtenir({ data: { profil: JSON.parse(cle) as Profil } })
        .then((resultat) => {
          if (!estActuel()) return;
          if (resultat.estDisponible) setBilan(resultat.bilan);
          else setErreur(resultat.raison);
        })
        .catch(() => estActuel() && setErreur(ERREUR_RESEAU));
    },
    [obtenir, cle],
  );

  return { bilan, erreur };
}
