import { useEffect, useState } from "react";
import { porteeDuProgramme } from "@/domain/direction/regles";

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

// Programme que la direction consulte, retenu sur l'appareil et partagé par toutes les sections de l'espace.
export function useProgrammeDirection() {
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
  return { programme, setProgramme, portee: porteeDuProgramme(programme) };
}
