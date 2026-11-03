import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import type { BilanProgramme } from "@/domain/bilan";
import type { Profil } from "@/domain/profil";
import { obtenirBilan } from "@/lib/recommandation.functions";
import { ERREUR_RESEAU } from "@/lib/erreurs";

// Bilan du dossier, recalculé quand le profil change.
export function useBilan(profil: Profil | null) {
  const obtenir = useServerFn(obtenirBilan);
  const [bilan, setBilan] = useState<BilanProgramme | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [estOccupe, setEstOccupe] = useState(false);
  const cle = profil ? JSON.stringify(profil) : null;

  useEffect(() => {
    if (!cle) return;
    let estActuel = true;
    setEstOccupe(true);
    setErreur(null);
    obtenir({ data: { profil: JSON.parse(cle) as Profil } })
      .then((resultat) => {
        if (!estActuel) return;
        if (resultat.estDisponible) setBilan(resultat.bilan);
        else setErreur(resultat.raison);
      })
      .catch(() => estActuel && setErreur(ERREUR_RESEAU))
      .finally(() => estActuel && setEstOccupe(false));
    return () => {
      estActuel = false;
    };
  }, [obtenir, cle]);

  return { bilan, erreur, estOccupe };
}
