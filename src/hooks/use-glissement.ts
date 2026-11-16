import { useRef, type PointerEvent } from "react";
import { amortir, indiceApresGlissement } from "@/lib/glissement";

// Mouvement à franchir avant de décider si le doigt glisse de côté ou fait défiler la page.
const SEUIL_INTENTION_PX = 10;
// Fenêtre sur laquelle la vitesse du doigt est mesurée au lâcher.
const FENETRE_VITESSE_MS = 100;
const RETOUR = "transform 0.42s var(--ressort)";

interface Point {
  x: number;
  t: number;
}

// Glisser le calendrier de côté pour passer à l'horaire voisin. Le contenu suit le doigt, résiste aux bords,
// et au lâcher la vitesse du geste décide. La souris garde le clic sur les blocs : le geste est pour le doigt.
export function useGlissement(indice: number, nombre: number, onIndice: (i: number) => void) {
  const element = useRef<HTMLDivElement>(null);
  const depart = useRef<{ x: number; y: number } | null>(null);
  const estHorizontal = useRef(false);
  const trace = useRef<Point[]>([]);

  const deplacer = (dx: number, transition: string) => {
    const el = element.current;
    if (!el) return;
    el.style.transition = transition;
    el.style.transform = dx === 0 ? "" : `translate3d(${dx}px, 0, 0)`;
  };

  const surAppui = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" || nombre < 2) return;
    depart.current = { x: e.clientX, y: e.clientY };
    estHorizontal.current = false;
    trace.current = [{ x: e.clientX, t: e.timeStamp }];
  };

  const surMouvement = (e: PointerEvent<HTMLDivElement>) => {
    const origine = depart.current;
    const el = element.current;
    if (!origine || !el) return;
    const dx = e.clientX - origine.x;
    const dy = e.clientY - origine.y;
    if (!estHorizontal.current) {
      if (Math.abs(dy) > SEUIL_INTENTION_PX && Math.abs(dy) > Math.abs(dx)) {
        depart.current = null;
        return;
      }
      if (Math.abs(dx) < SEUIL_INTENTION_PX) return;
      estHorizontal.current = true;
      el.setPointerCapture(e.pointerId);
    }
    trace.current = [...trace.current, { x: e.clientX, t: e.timeStamp }].filter(
      (p) => e.timeStamp - p.t <= FENETRE_VITESSE_MS,
    );
    const estAuBord = (dx > 0 && indice === 0) || (dx < 0 && indice === nombre - 1);
    deplacer(estAuBord ? amortir(dx, el.offsetWidth) : dx, "none");
  };

  const surLacher = (e: PointerEvent<HTMLDivElement>) => {
    const origine = depart.current;
    const el = element.current;
    depart.current = null;
    if (!origine || !el || !estHorizontal.current) return;
    const premier = trace.current[0];
    const duree = premier ? e.timeStamp - premier.t : 0;
    const vitesse = premier && duree > 0 ? ((e.clientX - premier.x) / duree) * 1000 : 0;
    const vise = indiceApresGlissement(
      e.clientX - origine.x,
      vitesse,
      el.offsetWidth,
      indice,
      nombre,
    );
    deplacer(0, RETOUR);
    if (vise !== indice) onIndice(vise);
  };

  return {
    ref: element,
    onPointerDown: surAppui,
    onPointerMove: surMouvement,
    onPointerUp: surLacher,
    onPointerCancel: surLacher,
  };
}
