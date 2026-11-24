import {
  DUREE_CONSERVATION_MOIS,
  traceRechercheSchema,
  type TraceRecherche,
} from "@/domain/direction/statistiques";
import { clientSupabase } from "@/server/supabase/client.server";
import { CONFIGURATION_SUPABASE } from "@/server/supabase/configuration.server";

// Traces anonymes des recherches. Supabase en production (table recherches_anonymes),
// mémoire de l'instance en local : rien n'est écrit sur disque.
interface DepotTraces {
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
      const { duree_premier_horaire_s, ...sansDuree } = trace;
      // La colonne n'écrit que quand la mesure existe : rien à gagner à envoyer une valeur nulle que la
      // production n'a peut-être pas encore (migration pas appliquée au moment du déploiement).
      try {
        await client.appeler(TABLE, {
          method: "POST",
          body: JSON.stringify(duree_premier_horaire_s === null ? sansDuree : trace),
        });
      } catch (erreur) {
        if (duree_premier_horaire_s === null) throw erreur;
        // La colonne peut ne pas encore exister : on retente une seule fois sans elle plutôt que de perdre
        // toute la trace pour un champ accessoire.
        await client.appeler(TABLE, { method: "POST", body: JSON.stringify(sansDuree) });
      }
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

export const depotTraces: DepotTraces = CONFIGURATION_SUPABASE
  ? depotSupabase(CONFIGURATION_SUPABASE.url, CONFIGURATION_SUPABASE.cle)
  : depotEnMemoire();
