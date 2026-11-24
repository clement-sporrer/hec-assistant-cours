import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import type { StatistiquesRecherches } from "@/domain/direction/statistiques";
import { periodeSchema } from "@/domain/direction/statistiques";
import { obtenirStatistiques } from "@/lib/fonctions/direction.functions";
import { PERIODE_PAR_DEFAUT } from "@/data/direction/direction";
import { ERREUR_RESEAU } from "@/lib/erreurs";

// Statistiques de la période choisie, rechargées à chaque changement de période.
export function useStatistiques() {
  const obtenir = useServerFn(obtenirStatistiques);
  const [periode, setPeriode] = useState<string>(PERIODE_PAR_DEFAUT);
  const [statistiques, setStatistiques] = useState<StatistiquesRecherches | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [estOccupe, setEstOccupe] = useState(true);

  useEffect(() => {
    let estActuel = true;
    const data = periodeSchema.parse({ jours: Number(periode) });
    setEstOccupe(true);
    setErreur(null);
    obtenir({ data })
      .then((resultat) => {
        if (!estActuel) return;
        if (resultat.estReussi) setStatistiques(resultat.donnees);
        else setErreur(resultat.message);
      })
      .catch(() => estActuel && setErreur(ERREUR_RESEAU))
      .finally(() => estActuel && setEstOccupe(false));
    return () => {
      estActuel = false;
    };
  }, [obtenir, periode]);

  return { periode, setPeriode, statistiques, erreur, estOccupe };
}
