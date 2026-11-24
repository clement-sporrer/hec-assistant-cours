import { scenarioGardeSchema, type ScenarioGarde } from "@/domain/direction/statistiques";
import { clientSupabase } from "@/server/supabase/client.server";
import { CONFIGURATION_SUPABASE } from "@/server/supabase/configuration.server";
import { limiteConservation, TRACES_LUES_MAX } from "@/server/statistiques/depot-traces.server";

// Clics « J'ai gardé ce scénario ». Supabase en production (table scenarios_gardes), mémoire en local.
// Même conservation que les traces : 12 mois.
interface DepotScenariosGardes {
  enregistrer(garde: ScenarioGarde): Promise<void>;
  lireDepuis(depuis: Date): Promise<ScenarioGarde[]>;
}

const TABLE = "scenarios_gardes";

function valider(lignes: unknown): ScenarioGarde[] {
  const valide = scenarioGardeSchema.array().safeParse(lignes);
  if (!valide.success)
    throw new Error(
      `Scénarios gardés illisibles : ${valide.error.issues[0]?.message ?? "format inattendu"}`,
    );
  return valide.data;
}

function depotSupabase(url: string, cle: string): DepotScenariosGardes {
  const client = clientSupabase(url, cle);
  return {
    async enregistrer(garde) {
      await client.appeler(TABLE, { method: "POST", body: JSON.stringify(garde) });
      const limite = limiteConservation(new Date(garde.survenue_le)).toISOString();
      await client.appeler(`${TABLE}?survenue_le=lt.${encodeURIComponent(limite)}`, {
        method: "DELETE",
      });
    },
    async lireDepuis(depuis) {
      const filtre = `survenue_le=gte.${encodeURIComponent(depuis.toISOString())}`;
      return valider(
        await client.appeler(
          `${TABLE}?select=programme,session_cible,rang,survenue_le&${filtre}&limit=${TRACES_LUES_MAX}`,
        ),
      );
    },
  };
}

function depotEnMemoire(): DepotScenariosGardes {
  let gardes: ScenarioGarde[] = [];
  return {
    async enregistrer(garde) {
      const limite = limiteConservation(new Date(garde.survenue_le)).toISOString();
      gardes = [...gardes.filter((g) => g.survenue_le >= limite), garde];
    },
    lireDepuis: async (depuis) => gardes.filter((g) => g.survenue_le >= depuis.toISOString()),
  };
}

export const depotScenariosGardes: DepotScenariosGardes = CONFIGURATION_SUPABASE
  ? depotSupabase(CONFIGURATION_SUPABASE.url, CONFIGURATION_SUPABASE.cle)
  : depotEnMemoire();
