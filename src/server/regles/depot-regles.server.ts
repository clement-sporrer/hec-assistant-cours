import { tmpdir } from "node:os";
import path from "node:path";
import { reglesProgrammeSchema, type Regle } from "@/domain/regles";
import type { StockageRegles } from "@/server/regles/stockage";
import { stockageFichier } from "@/server/regles/stockage-fichier.server";
import { stockageRedis } from "@/server/regles/stockage-redis.server";

// Règles du programme, hors du catalogue, modifiées en direct par la direction. Trois emplacements :
// - Redis géré si l'intégration Vercel est branchée (KV_REST_API_URL, KV_REST_API_TOKEN) : persistant ;
// - sinon sur Vercel, /tmp : effacé au redémarrage d'une instance, l'espace direction le dit ;
// - sinon en local, data/regles/ dans le repo.
const URL_REDIS = process.env["KV_REST_API_URL"];
const JETON_REDIS = process.env["KV_REST_API_TOKEN"];
const EST_SUR_VERCEL = Boolean(process.env["VERCEL"]);

function choisirStockage(): StockageRegles {
  if (URL_REDIS && JETON_REDIS) return stockageRedis(URL_REDIS, JETON_REDIS);
  if (EST_SUR_VERCEL) return stockageFichier(path.join(tmpdir(), "regles"));
  return stockageFichier(path.join(process.cwd(), "data", "regles"));
}

const stockage = choisirStockage();
export const EST_STOCKAGE_TEMPORAIRE = EST_SUR_VERCEL && !(URL_REDIS && JETON_REDIS);

// Règles versionnées dans le repo, intégrées au bundle : point de départ quand rien n'est enregistré.
const CHEMIN_REGLES_INITIALES = "/data/regles/regles-programme.json";
const reglesVersionnees = import.meta.glob<unknown>("/data/regles/regles-programme.json", {
  eager: true,
  import: "default",
});

export class ErreurDepotRegles extends Error {}

function valider(contenu: unknown, origine: string): Regle[] {
  const valide = reglesProgrammeSchema.safeParse(contenu);
  if (!valide.success)
    throw new ErreurDepotRegles(
      `Règles invalides (${origine}) : ${valide.error.issues[0]?.message ?? "format inattendu"}`,
    );
  return valide.data.regles;
}

function reglesInitiales(): Regle[] {
  const brut = reglesVersionnees[CHEMIN_REGLES_INITIALES];
  return brut === undefined ? [] : valider(brut, CHEMIN_REGLES_INITIALES);
}

// Les écritures d'une même instance passent l'une après l'autre : deux modifications ne s'écrasent pas.
let fileEcritures: Promise<unknown> = Promise.resolve();

export async function lireRegles(): Promise<Regle[]> {
  let brut: string | null;
  try {
    brut = await stockage.lire();
  } catch (erreur) {
    throw new ErreurDepotRegles(
      `Lecture des règles impossible (${stockage.emplacement}) : ${String(erreur)}`,
    );
  }
  if (brut === null) return reglesInitiales();
  let contenu: unknown;
  try {
    contenu = JSON.parse(brut);
  } catch (erreur) {
    throw new ErreurDepotRegles(`Règles illisibles (${stockage.emplacement}) : ${String(erreur)}`);
  }
  return valider(contenu, stockage.emplacement);
}

async function ecrireRegles(regles: Regle[]): Promise<void> {
  try {
    await stockage.ecrire(JSON.stringify({ regles }, null, 2));
  } catch (erreur) {
    throw new ErreurDepotRegles(
      `Écriture des règles impossible (${stockage.emplacement}) : ${String(erreur)}`,
    );
  }
}

// Lit, transforme et réécrit les règles dans une seule section critique.
export function modifierRegles(transformation: (regles: Regle[]) => Regle[]): Promise<Regle[]> {
  const suite = fileEcritures.then(async () => {
    const regles = transformation(await lireRegles());
    await ecrireRegles(regles);
    return regles;
  });
  fileEcritures = suite.catch(() => undefined);
  return suite;
}
