// Glisser d'un horaire à l'autre : où le geste s'arrêterait s'il continuait, et quel horaire il désigne.
// Mise en forme d'un geste, aucune décision sur les horaires.

// Décélération d'un défilement ordinaire : un petit geste vif va loin, un geste lent reste près.
const DECELERATION = 0.998;
// Part de la largeur qu'il faut dépasser, élan compris, pour changer d'horaire.
const PART_POUR_CHANGER = 0.35;
// Résistance au bord : passé le premier ou le dernier horaire, le calendrier suit de moins en moins.
const RESISTANCE_BORD = 0.55;

// Distance encore parcourue après le lâcher, pour une vitesse en pixels par seconde.
export const projeter = (vitesse: number) => ((vitesse / 1000) * DECELERATION) / (1 - DECELERATION);

// Au bord, le déplacement est amorti : il n'y a rien au-delà, mais le calendrier répond encore.
export const amortir = (depassement: number, largeur: number) =>
  (depassement * largeur * RESISTANCE_BORD) / (largeur + RESISTANCE_BORD * Math.abs(depassement));

// L'horaire visé au lâcher : le suivant si le geste (avec son élan) part assez loin à gauche, le précédent
// s'il part à droite, le même sinon. Jamais hors des horaires qui existent.
export function indiceApresGlissement(
  deplacement: number,
  vitesse: number,
  largeur: number,
  indice: number,
  nombre: number,
): number {
  const arrivee = deplacement + projeter(vitesse);
  const seuil = largeur * PART_POUR_CHANGER;
  const pas = arrivee <= -seuil ? 1 : arrivee >= seuil ? -1 : 0;
  return Math.min(nombre - 1, Math.max(0, indice + pas));
}
