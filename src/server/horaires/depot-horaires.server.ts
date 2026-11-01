import { sessionImporteeSchema, type SessionImportee } from "@/domain/horaires";
import { clientSupabase } from "@/server/supabase/client.server";

// Horaires importés par la direction. Supabase en production (table horaires_importes, une ligne par session),
// mémoire de l'instance en local.
export interface DepotHoraires {
  lire(): Promise<SessionImportee[]>;
  publier(sessions: SessionImportee[]): Promise<void>;
  retirer(sessionId: string): Promise<void>;
}

export class ErreurDepotHoraires extends Error {}

const TABLE = "horaires_importes";

function valider(lignes: unknown): SessionImportee[] {
  const valide = sessionImporteeSchema.array().safeParse(lignes);
  if (!valide.success)
    throw new ErreurDepotHoraires(
      `Horaires importés illisibles : ${valide.error.issues[0]?.message ?? "format inattendu"}`,
    );
  return valide.data;
}

function depotSupabase(url: string, cle: string): DepotHoraires {
  const client = clientSupabase(url, cle);
  return {
    lire: async () => valider(await client.appeler(`${TABLE}?select=*&order=session_id.asc`)),
    async publier(sessions) {
      // Une session déjà importée est remplacée (clé primaire session_id).
      await client.appeler(`${TABLE}?on_conflict=session_id`, {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify(sessions),
      });
    },
    async retirer(sessionId) {
      await client.appeler(`${TABLE}?session_id=eq.${encodeURIComponent(sessionId)}`, {
        method: "DELETE",
      });
    },
  };
}

function depotEnMemoire(): DepotHoraires {
  let importees: SessionImportee[] = [];
  return {
    lire: async () => importees,
    async publier(sessions) {
      const ids = new Set(sessions.map((s) => s.session_id));
      importees = [...importees.filter((s) => !ids.has(s.session_id)), ...sessions];
    },
    async retirer(sessionId) {
      importees = importees.filter((s) => s.session_id !== sessionId);
    },
  };
}

const URL_SUPABASE = process.env["SUPABASE_URL"];
const CLE_SUPABASE = process.env["SUPABASE_SECRET_KEY"];

export const EST_HORAIRES_EN_MEMOIRE = !(URL_SUPABASE && CLE_SUPABASE);
export const depotHoraires: DepotHoraires = EST_HORAIRES_EN_MEMOIRE
  ? depotEnMemoire()
  : depotSupabase(URL_SUPABASE!, CLE_SUPABASE!);

// Lecture qui dit ce qui a échoué sans exposer la réponse du stockage.
export async function lireHorairesImportes(): Promise<SessionImportee[]> {
  try {
    return await depotHoraires.lire();
  } catch (erreur) {
    if (erreur instanceof ErreurDepotHoraires) throw erreur;
    throw new ErreurDepotHoraires(`Lecture des horaires importés impossible : ${String(erreur)}`);
  }
}
