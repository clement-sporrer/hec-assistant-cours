import { useEffect, useState } from "react";
import {
  brouillonInitial,
  brouillonSchema,
  type Brouillon,
} from "@/components/assistant/etapes/brouillon";
import { DERNIERE_ETAPE } from "@/data/etapes";

// sessionStorage : survit au rechargement de l'onglet, disparaît à sa fermeture.
// On n'y garde que les réponses du formulaire (codes de cours, jamais le relevé ni les notes).
const CLE = "hec-assistant-cours:brouillon";

interface Sauvegarde {
  brouillon: Brouillon;
  etape: number;
}

function relire(): Sauvegarde | null {
  let brut: string | null;
  try {
    brut = window.sessionStorage.getItem(CLE);
  } catch {
    // Stockage bloqué (navigation privée stricte) : le formulaire marche sans.
    return null;
  }
  if (!brut) return null;
  try {
    const contenu = JSON.parse(brut) as { brouillon?: unknown; etape?: unknown };
    const brouillon = brouillonSchema.safeParse(contenu.brouillon);
    const etape = typeof contenu.etape === "number" ? contenu.etape : 0;
    if (!brouillon.success) return null;
    return { brouillon: brouillon.data, etape: Math.min(Math.max(0, etape), DERNIERE_ETAPE) };
  } catch {
    // JSON illisible : on repart d'un formulaire vide.
    return null;
  }
}

function ecrire(sauvegarde: Sauvegarde | null) {
  try {
    if (sauvegarde) window.sessionStorage.setItem(CLE, JSON.stringify(sauvegarde));
    else window.sessionStorage.removeItem(CLE);
  } catch {
    // Stockage plein ou bloqué : seule la reprise après rechargement est perdue.
  }
}

// Brouillon et étape du formulaire, repris après un rechargement de l'onglet.
export function useBrouillonOnglet() {
  const [brouillon, setBrouillon] = useState<Brouillon>(brouillonInitial);
  const [etape, setEtape] = useState(0);
  const [estRelu, setEstRelu] = useState(false);

  // Lu après le montage : le rendu serveur n'a pas accès au stockage du navigateur.
  useEffect(() => {
    const sauvegarde = relire();
    if (sauvegarde) {
      setBrouillon(sauvegarde.brouillon);
      setEtape(sauvegarde.etape);
    }
    setEstRelu(true);
  }, []);

  useEffect(() => {
    if (estRelu) ecrire({ brouillon, etape });
  }, [brouillon, etape, estRelu]);

  function effacer() {
    ecrire(null);
    setBrouillon(brouillonInitial());
    setEtape(0);
  }

  return { brouillon, setBrouillon, etape, setEtape, effacer };
}
