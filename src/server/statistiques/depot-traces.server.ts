import {
  DUREE_CONSERVATION_MOIS,
  traceRechercheSchema,
  type TraceRecherche,
} from "@/domain/statistiques";
import { clientSupabase } from "@/server/supabase/client.server";

// Traces anonymes des recherches. Supabase en production (table recherches_anonymes),
// mémoire de l'instance en local : rien n'est écrit sur disque.
export interface DepotTraces {
  enregistrer(trace: TraceRecherche): Promise<void>;
  lireDepuis(depuis: Date): Promise<TraceRecherche[]>;
}

const TABLE = "recherches_anonymes";
// Plafond de lecture : au-delà, le tableau de bord porte sur les plus récentes.
export const TRACES_LUES_MAX = 20_000;

export function limiteConservation(maintenant: Date): Date {
  const limite = new Date(maintenant);
  limite.setMonth(limite.getMonth() - DUREE_CONSERVATION_MOIS);
  return limite;
}

function valider(lignes: unknown): TraceRecherche[] {
  const valide = traceRechercheSchema.array().safeParse(lignes);
  if (!valide.success)
    throw new Error(`Traces illisibles : ${valide.error.issues[0]?.message ?? "format inattendu"}`);
  return valide.data;
}

function depotSupabase(url: string, cle: string): DepotTraces {
  const client = clientSupabase(url, cle);
  return {
    async enregistrer(trace) {
      await client.appeler(TABLE, { method: "POST", body: JSON.stringify(trace) });
      // Au-delà de 12 mois, une trace est supprimée.
      const limite = limiteConservation(new Date(trace.survenue_le)).toISOString();
      await client.appeler(`${TABLE}?survenue_le=lt.${encodeURIComponent(limite)}`, {
        method: "DELETE",
      });
    },
    async lireDepuis(depuis) {
      const filtre = `survenue_le=gte.${encodeURIComponent(depuis.toISOString())}`;
      const lignes = await client.appeler(
        `${TABLE}?select=*&${filtre}&order=survenue_le.desc&limit=${TRACES_LUES_MAX}`,
      );
      return valider(lignes);
    },
  };
}

function depotEnMemoire(): DepotTraces {
  let traces: TraceRecherche[] = [];
  return {
    async enregistrer(trace) {
      const limite = limiteConservation(new Date(trace.survenue_le)).toISOString();
      traces = [...traces.filter((t) => t.survenue_le >= limite), trace];
    },
    lireDepuis: async (depuis) =>
      traces.filter((t) => t.survenue_le >= depuis.toISOString()).slice(-TRACES_LUES_MAX),
  };
}

const URL_SUPABASE = process.env["SUPABASE_URL"];
const CLE_SUPABASE = process.env["SUPABASE_SECRET_KEY"];

export const depotTraces: DepotTraces =
  URL_SUPABASE && CLE_SUPABASE ? depotSupabase(URL_SUPABASE, CLE_SUPABASE) : depotEnMemoire();
