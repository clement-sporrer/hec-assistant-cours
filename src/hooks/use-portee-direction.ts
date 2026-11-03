import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { PORTEE_IA, porteeDuProgramme } from "@/domain/regles";
import { obtenirPorteeDirection, type PorteeDirection } from "@/lib/direction.functions";
import { ERREUR_RESEAU } from "@/lib/erreurs";

// Le dernier programme choisi, gardé sur l'appareil : une direction gère en général un seul programme.
const CLE_PROGRAMME = "credo:direction:programme";
const PROGRAMME_PAR_DEFAUT = "msc";

function relireProgramme(): string | null {
  try {
    return window.localStorage.getItem(CLE_PROGRAMME);
  } catch {
    // Stockage bloqué : on repart du programme par défaut.
    return null;
  }
}

function retenirProgramme(programme: string) {
  try {
    window.localStorage.setItem(CLE_PROGRAMME, programme);
  } catch {
    // Stockage bloqué : seul le rappel à la prochaine visite est perdu.
  }
}

// Programme dont la direction gère les règles : les programmes IA viennent avec la page, un autre est demandé une fois.
export function usePorteeDirection(porteeIa: PorteeDirection) {
  const obtenir = useServerFn(obtenirPorteeDirection);
  const [programme, setProgrammeEtat] = useState<string>(PROGRAMME_PAR_DEFAUT);
  // Lu après le montage : le rendu serveur n'a pas accès au stockage du navigateur.
  useEffect(() => {
    const retenu = relireProgramme();
    if (retenu) setProgrammeEtat(retenu);
  }, []);
  const setProgramme = (id: string) => {
    retenirProgramme(id);
    setProgrammeEtat(id);
  };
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
