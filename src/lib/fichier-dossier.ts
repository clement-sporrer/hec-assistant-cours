import { brouillonSchema, type Brouillon } from "@/components/assistant/etapes/brouillon";

// Le dossier dans un fichier que l'étudiant garde lui-même, pour changer d'appareil : codes de cours et préférences,
// jamais le relevé. Rien ne passe par le serveur.
export const NOM_FICHIER_DOSSIER = "dossier-choix-de-cours.json";
const VERSION_FICHIER = 1;

export const versContenuFichier = (brouillon: Brouillon) =>
  JSON.stringify({ version: VERSION_FICHIER, dossier: brouillon }, null, 2);

// Un fichier d'une autre forme (autre outil, version inconnue) est refusé, jamais complété.
export function depuisContenuFichier(texte: string): Brouillon | null {
  try {
    const contenu = JSON.parse(texte) as { version?: unknown; dossier?: unknown };
    if (contenu.version !== VERSION_FICHIER) return null;
    const dossier = brouillonSchema.safeParse(contenu.dossier);
    return dossier.success ? dossier.data : null;
  } catch {
    return null;
  }
}
