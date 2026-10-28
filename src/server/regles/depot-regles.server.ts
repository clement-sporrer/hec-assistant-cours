import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { reglesProgrammeSchema, type Regle } from "@/domain/regles";

// Règles du programme stockées hors du catalogue, dans un fichier JSON modifié en direct par la direction.
// Sur Vercel, seul /tmp est inscriptible et il disparaît au redémarrage d'une instance : les modifications
// y sont temporaires et l'espace direction le dit. Un hébergement réel demandera une base (voir README).
export const EST_STOCKAGE_TEMPORAIRE = Boolean(process.env["VERCEL"]);
const DOSSIER_REGLES = EST_STOCKAGE_TEMPORAIRE
  ? path.join(tmpdir(), "regles")
  : path.join(process.cwd(), "data", "regles");
const FICHIER_REGLES = path.join(DOSSIER_REGLES, "regles-programme.json");
const CODE_FICHIER_ABSENT = "ENOENT";

// Règles versionnées dans le repo, intégrées au bundle : point de départ quand le fichier n'existe pas encore.
const CHEMIN_REGLES_INITIALES = "/data/regles/regles-programme.json";
const reglesVersionnees = import.meta.glob<unknown>("/data/regles/regles-programme.json", {
  eager: true,
  import: "default",
});

export class ErreurDepotRegles extends Error {}

function reglesInitiales(): Regle[] {
  const brut = reglesVersionnees[CHEMIN_REGLES_INITIALES];
  if (brut === undefined) return [];
  const valide = reglesProgrammeSchema.safeParse(brut);
  if (!valide.success)
    throw new ErreurDepotRegles(
      `Règles versionnées invalides (${CHEMIN_REGLES_INITIALES}) : ${valide.error.issues[0]?.message ?? "format inattendu"}`,
    );
  return valide.data.regles;
}

// Les écritures passent l'une après l'autre : deux modifications simultanées ne s'écrasent pas.
let fileEcritures: Promise<unknown> = Promise.resolve();

export async function lireRegles(): Promise<Regle[]> {
  let brut: string;
  try {
    brut = await readFile(FICHIER_REGLES, "utf-8");
  } catch (erreur) {
    if ((erreur as NodeJS.ErrnoException).code === CODE_FICHIER_ABSENT) return reglesInitiales();
    throw new ErreurDepotRegles(
      `Lecture des règles impossible (${FICHIER_REGLES}) : ${String(erreur)}`,
    );
  }
  let contenu: unknown;
  try {
    contenu = JSON.parse(brut);
  } catch (erreur) {
    throw new ErreurDepotRegles(
      `Fichier de règles illisible (${FICHIER_REGLES}) : ${String(erreur)}`,
    );
  }
  const valide = reglesProgrammeSchema.safeParse(contenu);
  if (!valide.success)
    throw new ErreurDepotRegles(
      `Fichier de règles invalide (${FICHIER_REGLES}) : ${valide.error.issues[0]?.message ?? "format inattendu"}`,
    );
  return valide.data.regles;
}

async function ecrireRegles(regles: Regle[]): Promise<void> {
  const temporaire = `${FICHIER_REGLES}.${process.pid}.tmp`;
  try {
    await mkdir(DOSSIER_REGLES, { recursive: true });
    await writeFile(temporaire, JSON.stringify({ regles }, null, 2), "utf-8");
    await rename(temporaire, FICHIER_REGLES);
  } catch (erreur) {
    throw new ErreurDepotRegles(
      `Écriture des règles impossible (${FICHIER_REGLES}) : ${String(erreur)}`,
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
