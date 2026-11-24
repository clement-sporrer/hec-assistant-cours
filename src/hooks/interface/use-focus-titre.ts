import { useEffect, useRef } from "react";

const SELECTEUR_TITRE = "h1, h2";

// Quand l'écran ou l'étape change, le focus passe au nouveau titre : le clavier repart du haut
// et le lecteur d'écran annonce la nouvelle page. Rien au premier affichage, pour ne pas voler le focus.
export function useFocusTitre<T extends HTMLElement>(cle: unknown) {
  const conteneur = useRef<T>(null);
  const estPremierAffichage = useRef(true);
  useEffect(() => {
    if (estPremierAffichage.current) {
      estPremierAffichage.current = false;
      return;
    }
    const titre = conteneur.current?.querySelector<HTMLElement>(SELECTEUR_TITRE);
    if (!titre) return;
    titre.tabIndex = -1;
    titre.focus({ preventScroll: true });
  }, [cle]);
  return conteneur;
}
