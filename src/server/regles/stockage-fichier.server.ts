import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { StockageRegles } from "@/server/regles/stockage";

const CODE_FICHIER_ABSENT = "ENOENT";

// Fichier JSON sur disque, écrit de façon atomique (fichier temporaire puis renommage).
export function stockageFichier(dossier: string): StockageRegles {
  const fichier = path.join(dossier, "regles-programme.json");
  return {
    emplacement: fichier,
    async lire() {
      try {
        return await readFile(fichier, "utf-8");
      } catch (erreur) {
        if ((erreur as NodeJS.ErrnoException).code === CODE_FICHIER_ABSENT) return null;
        throw erreur;
      }
    },
    async ecrire(contenu) {
      const temporaire = `${fichier}.${process.pid}.tmp`;
      await mkdir(dossier, { recursive: true });
      await writeFile(temporaire, contenu, "utf-8");
      await rename(temporaire, fichier);
    },
  };
}
