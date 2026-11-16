// Limite de requêtes par adresse, en mémoire. Sur Vercel chaque instance a son compteur : c'est un frein aux
// rafales d'un script, pas un quota exact. L'adresse ne sert qu'à compter : jamais stockée, jamais journalisée.

// Large exprès : sur un campus, des dizaines d'étudiants sortent par la même adresse.
export const REQUETES_MAX_PAR_FENETRE = 600;
export const FENETRE_MS = 60_000;
// Au-delà, les fenêtres expirées sont retirées pour que la table ne grossisse pas sans fin.
const ADRESSES_SUIVIES_MAX = 5_000;
const ADRESSE_INCONNUE = "inconnue";

export interface Verdict {
  estAutorise: boolean;
  // Secondes avant la prochaine fenêtre, pour l'en-tête Retry-After.
  attenteS: number;
}

export interface Limiteur {
  autoriser(adresse: string, maintenant: number): Verdict;
}

export function creerLimiteur(
  max: number = REQUETES_MAX_PAR_FENETRE,
  fenetreMs: number = FENETRE_MS,
): Limiteur {
  const fenetres = new Map<string, { debut: number; nombre: number }>();

  const retirerExpirees = (maintenant: number) => {
    for (const [adresse, fenetre] of fenetres) {
      if (maintenant - fenetre.debut >= fenetreMs) fenetres.delete(adresse);
    }
  };

  return {
    autoriser(adresse, maintenant) {
      const fenetre = fenetres.get(adresse);
      if (!fenetre || maintenant - fenetre.debut >= fenetreMs) {
        if (fenetres.size >= ADRESSES_SUIVIES_MAX) retirerExpirees(maintenant);
        fenetres.set(adresse, { debut: maintenant, nombre: 1 });
        return { estAutorise: true, attenteS: 0 };
      }
      fenetre.nombre += 1;
      if (fenetre.nombre <= max) return { estAutorise: true, attenteS: 0 };
      return {
        estAutorise: false,
        attenteS: Math.ceil((fenetre.debut + fenetreMs - maintenant) / 1000),
      };
    },
  };
}

// Adresse du client telle que la plateforme la transmet. Vercel réécrit x-forwarded-for : le premier
// élément est l'adresse vue par son réseau, pas une valeur choisie par le client.
export function adresseDuClient(enTetes: Headers): string {
  const transmise = enTetes.get("x-forwarded-for")?.split(",")[0]?.trim();
  return transmise || enTetes.get("x-real-ip")?.trim() || ADRESSE_INCONNUE;
}
