// Appels à l'API REST de Supabase avec la clé secrète : seul le serveur y accède. Aucune dépendance ajoutée.
const DELAI_MAX_MS = 5000;

export interface ClientSupabase {
  // Corps JSON de la réponse (null si vide) ; une réponse non 2xx lève une erreur qui dit ce qui a échoué.
  appeler(chemin: string, init?: RequestInit): Promise<unknown>;
  // Nombre de lignes qui répondent au filtre, sans les télécharger.
  compter(chemin: string): Promise<number>;
}

async function envoyer(url: string, cle: string, chemin: string, init: RequestInit = {}) {
  const reponse = await fetch(`${url}/rest/v1/${chemin}`, {
    ...init,
    headers: { apikey: cle, "Content-Type": "application/json", ...init.headers },
    signal: AbortSignal.timeout(DELAI_MAX_MS),
  });
  const texte = await reponse.text();
  if (!reponse.ok)
    throw new Error(`Supabase ${chemin} refusé (HTTP ${reponse.status}) : ${texte.slice(0, 200)}`);
  return { reponse, texte };
}

export function clientSupabase(url: string, cle: string): ClientSupabase {
  return {
    async appeler(chemin, init) {
      const { texte } = await envoyer(url, cle, chemin, init);
      return texte ? JSON.parse(texte) : null;
    },
    async compter(chemin) {
      // PostgREST renvoie le total dans Content-Range (« 0-0/12 » ou « */0 »).
      const { reponse } = await envoyer(url, cle, chemin, {
        headers: { Prefer: "count=exact", Range: "0-0" },
      });
      const total = Number(reponse.headers.get("content-range")?.split("/")[1]);
      if (!Number.isFinite(total))
        throw new Error(`Supabase ${chemin} : total absent de la réponse`);
      return total;
    },
  };
}
