import type { StockageRegles } from "@/server/regles/stockage";

const CLE_REGLES = "regles-programme";
const DELAI_MAX_MS = 5000;

interface ReponseRedis {
  result?: unknown;
  error?: string;
}

// Redis géré (Upstash, via l'intégration Vercel), appelé par son API REST : aucune dépendance ajoutée.
export function stockageRedis(url: string, jeton: string): StockageRegles {
  async function commande(...arguments_: string[]): Promise<unknown> {
    const reponse = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${jeton}` },
      body: JSON.stringify(arguments_),
      signal: AbortSignal.timeout(DELAI_MAX_MS),
    });
    const corps = (await reponse.json()) as ReponseRedis;
    if (!reponse.ok || corps.error)
      throw new Error(
        `Redis ${arguments_[0]} refusé (HTTP ${reponse.status}) : ${corps.error ?? "réponse vide"}`,
      );
    return corps.result;
  }

  return {
    emplacement: `Redis, clé ${CLE_REGLES}`,
    async lire() {
      const valeur = await commande("GET", CLE_REGLES);
      return typeof valeur === "string" ? valeur : null;
    },
    async ecrire(contenu) {
      await commande("SET", CLE_REGLES, contenu);
    },
  };
}
