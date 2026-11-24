import { profilCreeSchema, type ProfilCree } from "@/domain/direction/statistiques";
import { clientSupabase } from "@/server/supabase/client.server";
import { CONFIGURATION_SUPABASE } from "@/server/supabase/configuration.server";
import { limiteConservation, TRACES_LUES_MAX } from "@/server/statistiques/depot-traces.server";

// Profils créés sur un appareil. Supabase en production (table profils_crees), mémoire en local.
// Même conservation que les traces : 12 mois.
interface DepotProfilsCrees {
  enregistrer(profil: ProfilCree): Promise<void>;
  lireDepuis(depuis: Date): Promise<ProfilCree[]>;
}

const TABLE = "profils_crees";

function valider(lignes: unknown): ProfilCree[] {
  const valide = profilCreeSchema.array().safeParse(lignes);
  if (!valide.success)
    throw new Error(
      `Profils créés illisibles : ${valide.error.issues[0]?.message ?? "format inattendu"}`,
    );
  return valide.data;
}

function depotSupabase(url: string, cle: string): DepotProfilsCrees {
  const client = clientSupabase(url, cle);
  return {
    async enregistrer(profil) {
      await client.appeler(TABLE, { method: "POST", body: JSON.stringify(profil) });
      const limite = limiteConservation(new Date(profil.survenue_le)).toISOString();
      await client.appeler(`${TABLE}?survenue_le=lt.${encodeURIComponent(limite)}`, {
        method: "DELETE",
      });
    },
    async lireDepuis(depuis) {
      const filtre = `survenue_le=gte.${encodeURIComponent(depuis.toISOString())}`;
      return valider(
        await client.appeler(
          `${TABLE}?select=programme,survenue_le&${filtre}&limit=${TRACES_LUES_MAX}`,
        ),
      );
    },
  };
}

function depotEnMemoire(): DepotProfilsCrees {
  let profils: ProfilCree[] = [];
  return {
    async enregistrer(profil) {
      const limite = limiteConservation(new Date(profil.survenue_le)).toISOString();
      profils = [...profils.filter((p) => p.survenue_le >= limite), profil];
    },
    lireDepuis: async (depuis) => profils.filter((p) => p.survenue_le >= depuis.toISOString()),
  };
}

export const depotProfilsCrees: DepotProfilsCrees = CONFIGURATION_SUPABASE
  ? depotSupabase(CONFIGURATION_SUPABASE.url, CONFIGURATION_SUPABASE.cle)
  : depotEnMemoire();
