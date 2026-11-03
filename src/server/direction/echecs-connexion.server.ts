import { clientSupabase } from "@/server/supabase/client.server";
import { CONFIGURATION_SUPABASE } from "@/server/supabase/configuration.server";

// Échecs récents de connexion à l'espace direction. Sur Vercel, chaque instance a sa propre mémoire :
// avec Supabase configuré, le compte est partagé par toutes les instances ; sinon (local), il reste en mémoire.
export interface EchecsConnexion {
  compterDepuis(depuis: Date): Promise<number>;
  enregistrer(maintenant: Date, purgerAvant: Date): Promise<void>;
}

const TABLE = "echecs_connexion_direction";

function echecsSupabase(url: string, cle: string): EchecsConnexion {
  const client = clientSupabase(url, cle);
  return {
    compterDepuis: (depuis) =>
      client.compter(
        `${TABLE}?select=id&survenu_le=gte.${encodeURIComponent(depuis.toISOString())}`,
      ),
    async enregistrer(maintenant, purgerAvant) {
      await client.appeler(TABLE, {
        method: "POST",
        body: JSON.stringify({ survenu_le: maintenant.toISOString() }),
      });
      // Les échecs hors de la fenêtre ne servent plus : la table reste minuscule.
      await client.appeler(
        `${TABLE}?survenu_le=lt.${encodeURIComponent(purgerAvant.toISOString())}`,
        { method: "DELETE" },
      );
    },
  };
}

function echecsEnMemoire(): EchecsConnexion {
  let echecs: number[] = [];
  return {
    compterDepuis: async (depuis) => echecs.filter((t) => t >= depuis.getTime()).length,
    async enregistrer(maintenant, purgerAvant) {
      echecs = [...echecs.filter((t) => t >= purgerAvant.getTime()), maintenant.getTime()];
    },
  };
}

export const echecsConnexion: EchecsConnexion = CONFIGURATION_SUPABASE
  ? echecsSupabase(CONFIGURATION_SUPABASE.url, CONFIGURATION_SUPABASE.cle)
  : echecsEnMemoire();
