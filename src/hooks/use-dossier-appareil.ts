import { useEffect, useState } from "react";
import {
  brouillonInitial,
  brouillonSchema,
  type Brouillon,
} from "@/components/assistant/etapes/brouillon";

// Le dossier vit sur l'appareil de l'étudiant (localStorage) : il survit à la fermeture du navigateur, ne quitte
// jamais l'appareil et s'efface d'un clic. On n'y garde que des codes de cours et des préférences, jamais le relevé.
const CLE = "hec-assistant-cours:dossier:v1";
// Ancien emplacement (onglet seulement) : repris une fois, puis effacé.
const CLE_ONGLET = "hec-assistant-cours:brouillon";

interface Sauvegarde {
  brouillon: Brouillon;
}

function lireSauvegarde(brut: string | null): Sauvegarde | null {
  if (!brut) return null;
  try {
    const contenu = JSON.parse(brut) as { brouillon?: unknown };
    const brouillon = brouillonSchema.safeParse(contenu.brouillon);
    return brouillon.success ? { brouillon: brouillon.data } : null;
  } catch {
    // JSON illisible : on repart d'un dossier vide.
    return null;
  }
}

function relire(): Sauvegarde | null {
  try {
    const sauvegarde = lireSauvegarde(window.localStorage.getItem(CLE));
    if (sauvegarde) return sauvegarde;
    const ancienne = lireSauvegarde(window.sessionStorage.getItem(CLE_ONGLET));
    window.sessionStorage.removeItem(CLE_ONGLET);
    return ancienne;
  } catch {
    // Stockage bloqué (navigation privée stricte) : le formulaire marche sans.
    return null;
  }
}

function ecrire(sauvegarde: Sauvegarde | null) {
  try {
    if (sauvegarde) window.localStorage.setItem(CLE, JSON.stringify(sauvegarde));
    else window.localStorage.removeItem(CLE);
  } catch {
    // Stockage plein ou bloqué : seule la reprise à la prochaine visite est perdue.
  }
}

// Dossier repris à chaque visite sur cet appareil.
export function useDossierAppareil() {
  const [brouillon, setBrouillon] = useState<Brouillon>(brouillonInitial);
  const [estRelu, setEstRelu] = useState(false);

  // Lu après le montage : le rendu serveur n'a pas accès au stockage du navigateur.
  useEffect(() => {
    const sauvegarde = relire();
    if (sauvegarde) {
      setBrouillon(sauvegarde.brouillon);
    }
    setEstRelu(true);
  }, []);

  useEffect(() => {
    if (estRelu) ecrire({ brouillon });
  }, [brouillon, estRelu]);

  function effacer() {
    ecrire(null);
    setBrouillon(brouillonInitial());
  }

  return { brouillon, setBrouillon, effacer, estRelu };
}
