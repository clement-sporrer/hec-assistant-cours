import { useRef, type PointerEvent } from "react";
import {
  amortir,
  garderRecents,
  indiceApresGlissement,
  RETOUR_RESSORT,
  vitesseAuLacher,
  type PointDuGeste,
} from "@/lib/interaction/glissement";

// Mouvement à franchir avant de décider si le doigt glisse de côté ou fait défiler la page.
const SEUIL_INTENTION_PX = 10;

// Glisser le calendrier de côté pour passer à l'horaire voisin. Le contenu suit le doigt, résiste aux bords,
// et au lâcher la vitesse du geste décide. La souris garde le clic sur les blocs : le geste est pour le doigt.
export function useGlissement(indice: number, nombre: number, onIndice: (i: number) => void) {
  const element = useRef<HTMLDivElement>(null);
  const depart = useRef<{ x: number; y: number } | null>(null);
  const estHorizontal = useRef(false);
  const trace = useRef<PointDuGeste[]>([]);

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
    trace.current = [{ position: e.clientX, t: e.timeStamp }];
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
    trace.current = garderRecents(trace.current, { position: e.clientX, t: e.timeStamp });
    const estAuBord = (dx > 0 && indice === 0) || (dx < 0 && indice === nombre - 1);
    deplacer(estAuBord ? amortir(dx, el.offsetWidth) : dx, "none");
  };

  const surLacher = (e: PointerEvent<HTMLDivElement>) => {
    const origine = depart.current;
    const el = element.current;
    depart.current = null;
    if (!origine || !el || !estHorizontal.current) return;
    const vitesse = vitesseAuLacher(trace.current, e.clientX, e.timeStamp);
    const vise = indiceApresGlissement(
      e.clientX - origine.x,
      vitesse,
      el.offsetWidth,
      indice,
      nombre,
    );
    deplacer(0, RETOUR_RESSORT);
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
