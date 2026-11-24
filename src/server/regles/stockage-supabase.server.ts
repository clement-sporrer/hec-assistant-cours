import { ConflitRegles, type StockageRegles } from "@/server/regles/stockage";
import { clientSupabase } from "@/server/supabase/client.server";

// Table public.regles_programme (supabase/migrations/) : une ligne par règle, remplacées d'un bloc par la fonction
// remplacer_regles, qui n'écrit que si regles_version n'a pas bougé depuis la lecture. Deux instances qui
// enregistrent en même temps ne s'écrasent donc pas : la seconde est refusée.
const TABLE = "regles_programme";
const TABLE_VERSION = "regles_version";
const FONCTION_REMPLACEMENT = "remplacer_regles";
// Message levé par remplacer_regles quand la version a changé.
const MESSAGE_CONFLIT = "conflit_regles";

export function stockageSupabase(url: string, cleSecrete: string): StockageRegles {
  const client = clientSupabase(url, cleSecrete);
  return {
    emplacement: `Supabase, table ${TABLE}`,
    async lire() {
      const lignes = await client.appeler(`${TABLE}?select=*&order=mis_a_jour_le.asc`);
      if (!Array.isArray(lignes)) throw new Error("réponse inattendue (liste attendue)");
      return lignes;
    },
    async lireVersion() {
      const lignes = await client.appeler(`${TABLE_VERSION}?select=version`);
      const version = Array.isArray(lignes) ? (lignes[0] as { version?: unknown })?.version : null;
      if (typeof version !== "number") throw new Error("version des règles absente");
      return version;
    },
    async ecrire(regles, versionLue) {
      try {
        await client.appeler(`rpc/${FONCTION_REMPLACEMENT}`, {
          method: "POST",
          body: JSON.stringify({ regles, version_lue: versionLue }),
        });
      } catch (erreur) {
        if (erreur instanceof Error && erreur.message.includes(MESSAGE_CONFLIT))
          throw new ConflitRegles(erreur.message);
        throw erreur;
      }
    },
  };
}
