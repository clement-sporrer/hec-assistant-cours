// La vue d'ensemble de la direction mise en phrases : montants arrondis, nombres, accords.
// Les tris et les comptes sont dans le domaine (domain/direction/priorites.ts).

const MILLION = 1_000_000;
const NOMBRE = new Intl.NumberFormat("fr-CA", { maximumFractionDigits: 0 });
const DECIMALE = new Intl.NumberFormat("fr-CA", { maximumFractionDigits: 1 });

// « 1,2 M$ », « 126 500 $ » : un ordre de grandeur, jamais un montant au dollar près.
export const montantArrondi = (montant: number) =>
  montant >= MILLION
    ? `${DECIMALE.format(montant / MILLION)} M$`
    : `${NOMBRE.format(Math.round(montant / 500) * 500)} $`;

export const nombre = (n: number) => NOMBRE.format(n);

// Le chiffre d'un constat s'écrit en grand à côté : la phrase le continue, accordée, sans le répéter.
export const accorder = (n: number, singulier: string, pluriel: string) =>
  n > 1 ? pluriel : singulier;
