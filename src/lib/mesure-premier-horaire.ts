// Mesure anonyme : de l'arrivée sur l'écran de bienvenue (première visite) au premier horaire obtenu.
// Gardée dans sessionStorage, un onglet à la fois : jamais écrite deux fois, jamais partagée entre onglets,
// effacée dès la première recherche réussie pour que les suivantes ne la renvoient pas.
const CLE = "hec-assistant-cours:arrivee:v1";

// Appelé au montage de l'écran de bienvenue. N'écrase jamais un instant déjà noté : la mesure reste celle
// de la vraie première visite, même si l'étudiant revient à la bienvenue (recommencer) dans le même onglet.
export function noterArriveeBienvenue() {
  try {
    if (window.sessionStorage.getItem(CLE) === null)
      window.sessionStorage.setItem(CLE, String(Date.now()));
  } catch {
    // Stockage bloqué (navigation privée stricte) : la durée ne sera simplement pas mesurée pour cette visite.
  }
}

// Secondes entières depuis l'arrivée notée ; null sans instant (étudiant revenu avec un dossier déjà
// enregistré, stockage bloqué, ou instant illisible).
export function dureeDepuisArriveeBienvenue(): number | null {
  try {
    const brut = window.sessionStorage.getItem(CLE);
    if (brut === null) return null;
    const instant = Number(brut);
    return Number.isFinite(instant) ? Math.round((Date.now() - instant) / 1000) : null;
  } catch {
    return null;
  }
}

// Appelé après la première recherche réussie de l'onglet : les suivantes n'ont plus d'instant à envoyer.
export function effacerArriveeBienvenue() {
  try {
    window.sessionStorage.removeItem(CLE);
  } catch {
    // Rien à faire : l'instant n'a de toute façon pas pu être lu non plus.
  }
}
