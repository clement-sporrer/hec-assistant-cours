import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { StockageRegles } from "@/server/regles/stockage";

const CODE_FICHIER_ABSENT = "ENOENT";

// Une seule instance écrit ce fichier (en local, ou /tmp d'une instance Vercel) : la file du dépôt suffit.
const VERSION_UNIQUE = 0;

// Fichier JSON { regles: [...] } sur disque, écrit de façon atomique (fichier temporaire puis renommage).
export function stockageFichier(dossier: string): StockageRegles {
  const fichier = path.join(dossier, "regles-programme.json");
  return {
    emplacement: fichier,
    async lire() {
      let brut: string;
      try {
        brut = await readFile(fichier, "utf-8");
      } catch (erreur) {
        if ((erreur as NodeJS.ErrnoException).code === CODE_FICHIER_ABSENT) return null;
        throw erreur;
      }
      const contenu = JSON.parse(brut) as { regles?: unknown };
      if (!Array.isArray(contenu.regles)) throw new Error("clé « regles » absente ou invalide");
      return contenu.regles;
    },
    lireVersion: async () => VERSION_UNIQUE,
    async ecrire(regles) {
      const temporaire = `${fichier}.${process.pid}.tmp`;
      await mkdir(dossier, { recursive: true });
      await writeFile(temporaire, JSON.stringify({ regles }, null, 2), "utf-8");
      await rename(temporaire, fichier);
    },
  };
}
