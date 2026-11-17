import { useRef, type PointerEvent, type RefObject } from "react";
import { projeter } from "@/lib/glissement";

// Part de la hauteur de la feuille qu'il faut dépasser, élan compris, pour qu'elle se ferme.
const PART_POUR_FERMER = 0.35;
const FENETRE_VITESSE_MS = 100;
const RETOUR = "transform 0.42s var(--ressort)";

// Tirer une feuille vers le bas pour la fermer : elle suit le doigt, et au lâcher l'élan décide. Le geste part
// de l'en-tête de la feuille, pour ne pas voler le défilement de son contenu. Pour le doigt seulement.
export function useTirerPourFermer(feuille: RefObject<HTMLElement | null>, onFermer: () => void) {
  const depart = useRef<number | null>(null);
  const trace = useRef<{ y: number; t: number }[]>([]);

  const deplacer = (dy: number, transition: string) => {
    const el = feuille.current;
    if (!el) return;
    el.style.transition = transition;
    el.style.transform = dy === 0 ? "" : `translate3d(0, ${dy}px, 0)`;
  };

  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse") return;
      depart.current = e.clientY;
      trace.current = [{ y: e.clientY, t: e.timeStamp }];
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (depart.current === null) return;
      trace.current = [...trace.current, { y: e.clientY, t: e.timeStamp }].filter(
        (p) => e.timeStamp - p.t <= FENETRE_VITESSE_MS,
      );
      // La feuille ne monte pas plus haut que sa place : seul le tirage vers le bas la déplace.
      deplacer(Math.max(0, e.clientY - depart.current), "none");
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      const origine = depart.current;
      const el = feuille.current;
      depart.current = null;
      if (origine === null || !el) return;
      const premier = trace.current[0];
      const duree = premier ? e.timeStamp - premier.t : 0;
      const vitesse = premier && duree > 0 ? ((e.clientY - premier.y) / duree) * 1000 : 0;
      const arrivee = e.clientY - origine + projeter(vitesse);
      deplacer(0, RETOUR);
      if (arrivee > el.offsetHeight * PART_POUR_FERMER) onFermer();
    },
    onPointerCancel: () => {
      depart.current = null;
      deplacer(0, RETOUR);
    },
  };
}
