// Part arrondie en pour cent ; 0 quand il n'y a rien à diviser.
export const part = (n: number, total: number) => (total === 0 ? 0 : Math.round((n / total) * 100));
