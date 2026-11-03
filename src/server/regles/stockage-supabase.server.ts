import type { StockageRegles } from "@/server/regles/stockage";
import { clientSupabase } from "@/server/supabase/client.server";

// Table public.regles_programme (supabase/migrations/) : une ligne par règle, remplacées d'un bloc par la fonction
// remplacer_regles pour qu'une modification de la direction soit enregistrée entière ou pas du tout.
const TABLE = "regles_programme";
const FONCTION_REMPLACEMENT = "remplacer_regles";

export function stockageSupabase(url: string, cleSecrete: string): StockageRegles {
  const client = clientSupabase(url, cleSecrete);
  return {
    emplacement: `Supabase, table ${TABLE}`,
    async lire() {
      const lignes = await client.appeler(`${TABLE}?select=*&order=mis_a_jour_le.asc`);
      if (!Array.isArray(lignes)) throw new Error("réponse inattendue (liste attendue)");
      return lignes;
    },
    async ecrire(regles) {
      await client.appeler(`rpc/${FONCTION_REMPLACEMENT}`, {
        method: "POST",
        body: JSON.stringify({ regles }),
      });
    },
  };
}
