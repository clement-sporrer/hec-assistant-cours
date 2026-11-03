import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import type { Plan, PlanDemande } from "@/domain/plan";
import { obtenirPlan } from "@/lib/recommandation.functions";
import { ERREUR_RESEAU } from "@/lib/erreurs";

// Plan jusqu'à la fin des cours, recalculé quand le dossier, les préférences ou l'été changent.
export function usePlan(demande: PlanDemande | null) {
  const obtenir = useServerFn(obtenirPlan);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [estOccupe, setEstOccupe] = useState(false);
  const cle = demande ? JSON.stringify(demande) : null;

  useEffect(() => {
    if (!cle) return;
    let estActuel = true;
    setEstOccupe(true);
    setErreur(null);
    obtenir({ data: JSON.parse(cle) as PlanDemande })
      .then((resultat) => {
        if (!estActuel) return;
        if (resultat.estDisponible) setPlan(resultat.plan);
        else setErreur(resultat.raison);
      })
      .catch(() => estActuel && setErreur(ERREUR_RESEAU))
      .finally(() => estActuel && setEstOccupe(false));
    return () => {
      estActuel = false;
    };
  }, [obtenir, cle]);

  return { plan, erreur, estOccupe };
}
