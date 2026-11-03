import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { PORTEE_IA, porteeDuProgramme } from "@/domain/regles";
import { obtenirPorteeDirection, type PorteeDirection } from "@/lib/direction.functions";
import { ERREUR_RESEAU } from "@/hooks/use-action-direction";

// Programme dont la direction gère les règles : les programmes IA viennent avec la page, un autre est demandé une fois.
export function usePorteeDirection(porteeIa: PorteeDirection) {
  const obtenir = useServerFn(obtenirPorteeDirection);
  const [programme, setProgramme] = useState<string>("msc");
  const [chargees, setChargees] = useState<Record<string, PorteeDirection>>({});
  const [erreur, setErreur] = useState<string | null>(null);
  const portee = porteeDuProgramme(programme);
  const donnees = portee === PORTEE_IA ? porteeIa : (chargees[portee] ?? null);

  useEffect(() => {
    if (portee === PORTEE_IA || chargees[portee]) return;
    let estActuel = true;
    setErreur(null);
    obtenir({ data: { programme: portee } })
      .then((resultat) => {
        if (!estActuel) return;
        if (resultat.estReussi) setChargees((c) => ({ ...c, [portee]: resultat.donnees }));
        else setErreur(resultat.message);
      })
      .catch(() => estActuel && setErreur(ERREUR_RESEAU));
    return () => {
      estActuel = false;
    };
  }, [obtenir, portee, chargees]);

  return { programme, setProgramme, portee, donnees, erreur };
}
