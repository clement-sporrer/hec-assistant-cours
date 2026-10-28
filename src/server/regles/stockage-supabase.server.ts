import type { StockageRegles } from "@/server/regles/stockage";

// Table public.regles_programme (supabase/migrations/), appelée par l'API REST de Supabase avec la clé
// secrète : seul le serveur y accède. Aucune dépendance ajoutée, deux appels suffisent.
const TABLE = "regles_programme";
const FONCTION_REMPLACEMENT = "remplacer_regles";
const DELAI_MAX_MS = 5000;

export function stockageSupabase(url: string, cleSecrete: string): StockageRegles {
  async function appeler(chemin: string, init: RequestInit = {}): Promise<unknown> {
    const reponse = await fetch(`${url}/rest/v1/${chemin}`, {
      ...init,
      headers: { apikey: cleSecrete, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(DELAI_MAX_MS),
    });
    const texte = await reponse.text();
    if (!reponse.ok)
      throw new Error(
        `Supabase ${chemin} refusé (HTTP ${reponse.status}) : ${texte.slice(0, 200)}`,
      );
    return texte ? JSON.parse(texte) : null;
  }

  return {
    emplacement: `Supabase, table ${TABLE}`,
    async lire() {
      const lignes = await appeler(`${TABLE}?select=*&order=mis_a_jour_le.asc`);
      if (!Array.isArray(lignes)) throw new Error("réponse inattendue (liste attendue)");
      return lignes;
    },
    async ecrire(regles) {
      await appeler(`rpc/${FONCTION_REMPLACEMENT}`, {
        method: "POST",
        body: JSON.stringify({ regles }),
      });
    },
  };
}
