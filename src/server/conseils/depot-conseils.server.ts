import { conseilsSchema, type Conseils } from "@/domain/conseils";
import { clientSupabase } from "@/server/supabase/client.server";
import { CONFIGURATION_SUPABASE } from "@/server/supabase/configuration.server";

// Recommandations de la direction, une par portée de programme. Supabase en production (table conseils_direction),
// mémoire de l'instance en local : effacée au redémarrage, l'espace direction le dit.
export interface DepotConseils {
  lire(programme: string): Promise<Conseils | null>;
  enregistrer(conseils: Conseils): Promise<void>;
  retirer(programme: string): Promise<void>;
}

export class ErreurDepotConseils extends Error {}

const TABLE = "conseils_direction";

function valider(lignes: unknown): Conseils | null {
  if (!Array.isArray(lignes) || lignes.length === 0) return null;
  const valide = conseilsSchema.safeParse(lignes[0]);
  if (!valide.success)
    throw new ErreurDepotConseils(
      `Recommandations illisibles : ${valide.error.issues[0]?.message ?? "format inattendu"}`,
    );
  return valide.data;
}

function depotSupabase(url: string, cle: string): DepotConseils {
  const client = clientSupabase(url, cle);
  return {
    lire: async (programme) =>
      valider(
        await client.appeler(`${TABLE}?select=*&programme=eq.${encodeURIComponent(programme)}`),
      ),
    async enregistrer(conseils) {
      // Un texte déjà enregistré pour ce programme est remplacé (clé primaire programme).
      await client.appeler(`${TABLE}?on_conflict=programme`, {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify(conseils),
      });
    },
    async retirer(programme) {
      await client.appeler(`${TABLE}?programme=eq.${encodeURIComponent(programme)}`, {
        method: "DELETE",
      });
    },
  };
}

export function depotConseilsEnMemoire(): DepotConseils {
  const parProgramme = new Map<string, Conseils>();
  return {
    lire: async (programme) => parProgramme.get(programme) ?? null,
    async enregistrer(conseils) {
      parProgramme.set(conseils.programme, conseils);
    },
    async retirer(programme) {
      parProgramme.delete(programme);
    },
  };
}

export const EST_CONSEILS_EN_MEMOIRE = CONFIGURATION_SUPABASE === null;
export const depotConseils: DepotConseils = CONFIGURATION_SUPABASE
  ? depotSupabase(CONFIGURATION_SUPABASE.url, CONFIGURATION_SUPABASE.cle)
  : depotConseilsEnMemoire();

// Lecture qui dit ce qui a échoué sans exposer la réponse du stockage.
export async function lireConseils(programme: string): Promise<Conseils | null> {
  try {
    return await depotConseils.lire(programme);
  } catch (erreur) {
    if (erreur instanceof ErreurDepotConseils) throw erreur;
    throw new ErreurDepotConseils(`Lecture des recommandations impossible : ${String(erreur)}`);
  }
}

export async function ecrireConseils(conseils: Conseils): Promise<void> {
  try {
    await depotConseils.enregistrer(conseils);
  } catch (erreur) {
    throw new ErreurDepotConseils(
      `Enregistrement des recommandations impossible : ${String(erreur)}`,
    );
  }
}

export async function retirerConseils(programme: string): Promise<void> {
  try {
    await depotConseils.retirer(programme);
  } catch (erreur) {
    throw new ErreurDepotConseils(`Retrait des recommandations impossible : ${String(erreur)}`);
  }
}
