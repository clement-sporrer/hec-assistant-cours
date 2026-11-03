import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import type { Referentiel } from "@/domain/recommandation";
import { estProgrammeIa } from "@/domain/profil";
import { obtenirReferentiel } from "@/lib/recommandation.functions";
import { ERREUR_RESEAU } from "@/hooks/use-action-direction";

// Référentiel du programme choisi : celui des programmes IA vient avec la page, un autre est demandé une fois.
export function useReferentiel(referentielIa: Referentiel, programme: string) {
  const obtenir = useServerFn(obtenirReferentiel);
  const [charges, setCharges] = useState<Record<string, Referentiel>>({});
  const [erreur, setErreur] = useState<string | null>(null);
  const estIa = estProgrammeIa(programme);
  const referentiel = estIa ? referentielIa : (charges[programme] ?? null);

  useEffect(() => {
    if (estIa || charges[programme]) return;
    let estActuel = true;
    setErreur(null);
    obtenir({ data: { programme } })
      .then((resultat) => {
        if (!estActuel) return;
        if (resultat.estDisponible)
          setCharges((c) => ({ ...c, [programme]: resultat.referentiel }));
        else setErreur(resultat.raison);
      })
      .catch(() => estActuel && setErreur(ERREUR_RESEAU));
    return () => {
      estActuel = false;
    };
  }, [obtenir, programme, estIa, charges]);

  return { referentiel, erreur };
}
