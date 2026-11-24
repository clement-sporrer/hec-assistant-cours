import { tmpdir } from "node:os";
import path from "node:path";
import { reglesProgrammeSchema, type Regle } from "@/domain/direction/regles";
import { ConflitRegles, type StockageRegles } from "@/server/regles/stockage";
import { stockageFichier } from "@/server/regles/stockage-fichier.server";
import { stockageSupabase } from "@/server/regles/stockage-supabase.server";
import { CONFIGURATION_SUPABASE } from "@/server/supabase/configuration.server";

// Règles du programme, hors du catalogue, modifiées en direct par la direction. Trois emplacements :
// - Supabase si SUPABASE_URL et SUPABASE_SECRET_KEY sont définis : persistant (production) ;
// - sinon sur Vercel, /tmp : effacé au redémarrage d'une instance, l'espace direction le dit ;
// - sinon en local, data/regles/ dans le repo.
const EST_SUR_VERCEL = Boolean(process.env["VERCEL"]);

function choisirStockage(): StockageRegles {
  if (CONFIGURATION_SUPABASE)
    return stockageSupabase(CONFIGURATION_SUPABASE.url, CONFIGURATION_SUPABASE.cle);
  if (EST_SUR_VERCEL) return stockageFichier(path.join(tmpdir(), "regles"));
  return stockageFichier(path.join(process.cwd(), "data", "regles"));
}

const stockage = choisirStockage();
export const EST_STOCKAGE_TEMPORAIRE = EST_SUR_VERCEL && CONFIGURATION_SUPABASE === null;

// Règles versionnées dans le repo, intégrées au bundle : point de départ quand aucun fichier n'existe.
const CHEMIN_REGLES_INITIALES = "/data/regles/regles-programme.json";
const reglesVersionnees = import.meta.glob<unknown>("/data/regles/regles-programme.json", {
  eager: true,
  import: "default",
});

export class ErreurDepotRegles extends Error {}

function valider(regles: unknown, origine: string): Regle[] {
  const valide = reglesProgrammeSchema.safeParse({ regles });
  if (!valide.success)
    throw new ErreurDepotRegles(
      `Règles invalides (${origine}) : ${valide.error.issues[0]?.message ?? "format inattendu"}`,
    );
  return valide.data.regles;
}

function reglesInitiales(): Regle[] {
  const brut = reglesVersionnees[CHEMIN_REGLES_INITIALES] as { regles?: unknown } | undefined;
  return brut === undefined ? [] : valider(brut.regles, CHEMIN_REGLES_INITIALES);
}

// Une écriture refusée parce qu'une autre instance a enregistré entre-temps est refaite sur les règles relues.
const TENTATIVES_ECRITURE = 3;

async function lire<T>(cible: StockageRegles, lecture: () => Promise<T>): Promise<T> {
  try {
    return await lecture();
  } catch (erreur) {
    throw new ErreurDepotRegles(
      `Lecture des règles impossible (${cible.emplacement}) : ${String(erreur)}`,
    );
  }
}

export async function lireRegles(): Promise<Regle[]> {
  const brut = await lire(stockage, () => stockage.lire());
  return brut === null ? reglesInitiales() : valider(brut, stockage.emplacement);
}

// Lit, transforme et réécrit les règles. Si une autre instance a écrit entre la lecture et l'écriture,
// la transformation est rejouée sur ses règles : aucune des deux modifications n'est perdue.
export async function modifierDans(
  cible: StockageRegles,
  transformation: (regles: Regle[]) => Regle[],
  initiales: () => Regle[] = reglesInitiales,
): Promise<Regle[]> {
  for (let tentative = 1; tentative <= TENTATIVES_ECRITURE; tentative++) {
    // La version d'abord : une écriture glissée entre les deux lectures la rend périmée, jamais l'inverse.
    const version = await lire(cible, () => cible.lireVersion());
    const brut = await lire(cible, () => cible.lire());
    const regles = transformation(brut === null ? initiales() : valider(brut, cible.emplacement));
    try {
      await cible.ecrire(regles, version);
      return regles;
    } catch (erreur) {
      if (erreur instanceof ConflitRegles) continue;
      throw new ErreurDepotRegles(
        `Écriture des règles impossible (${cible.emplacement}) : ${String(erreur)}`,
      );
    }
  }
  throw new ErreurDepotRegles(
    "Les règles ont été modifiées en même temps ailleurs. Réessayez dans un instant.",
  );
}

// Les écritures d'une même instance passent l'une après l'autre ; entre instances, la version tranche.
let fileEcritures: Promise<unknown> = Promise.resolve();

export function modifierRegles(transformation: (regles: Regle[]) => Regle[]): Promise<Regle[]> {
  const suite = fileEcritures.then(() => modifierDans(stockage, transformation));
  fileEcritures = suite.catch(() => undefined);
  return suite;
}
