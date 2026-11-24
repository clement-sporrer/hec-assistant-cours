import { useEffect, type DependencyList } from "react";

// Un effet qui appelle le serveur : sa réponse n'est appliquée que si l'effet est encore le plus récent.
// Chaque hook garde sa propre politique (remise à zéro, erreur, chargement) ; seule la garde est commune.
// Les dépendances sont vérifiées par la règle react-hooks/exhaustive-deps (additionalHooks dans eslint.config.js).
export function useEffetAnnulable(
  effet: (estActuel: () => boolean) => void,
  dependances: DependencyList,
) {
  useEffect(() => {
    let estActuel = true;
    effet(() => estActuel);
    return () => {
      estActuel = false;
    };
    // L'appelant déclare ses dépendances ; la règle les contrôle à l'appel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependances);
}
