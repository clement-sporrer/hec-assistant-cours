import { useEffect, useState } from "react";
import type { ModeImpression } from "@/components/assistant/impression/ImpressionHoraire";
import { useFichesCours } from "@/hooks/use-fiches-cours";

// Imprimer : choisir le contenu, attendre les descriptions s'il en faut, ouvrir l'impression du navigateur,
// puis revenir à l'écran. Le document imprimé n'existe que le temps de l'impression.
export function useImpression(codes: string[]) {
  const [mode, setMode] = useState<ModeImpression | null>(null);
  const fiches = useFichesCours(codes, mode === "avec_fiches");
  const estPret = mode === "horaire" || (mode === "avec_fiches" && fiches !== null);

  useEffect(() => {
    if (!estPret) return;
    const terminer = () => setMode(null);
    window.addEventListener("afterprint", terminer, { once: true });
    const image = requestAnimationFrame(() => window.print());
    return () => {
      cancelAnimationFrame(image);
      window.removeEventListener("afterprint", terminer);
    };
  }, [estPret]);

  return { mode, fiches, imprimer: setMode, estEnPreparation: mode !== null && !estPret };
}
