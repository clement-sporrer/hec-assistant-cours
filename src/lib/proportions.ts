// Part arrondie en pour cent ; 0 quand il n'y a rien à diviser.
export const part = (n: number, total: number) => (total === 0 ? 0 : Math.round((n / total) * 100));

// Largeur d'une jauge en pour cent, plafonnée à 100 ; un total nul compte comme atteint.
export const largeurJauge = (n: number, total: number) =>
  `${Math.min(100, total === 0 ? 100 : (n / total) * 100)}%`;
