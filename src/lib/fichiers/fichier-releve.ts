import { TAILLE_MAX_RELEVE_OCTETS } from "@/lib/fonctions/releve.functions";

const TYPE_PDF = "application/pdf";

// Ce qui empêche d'envoyer le fichier, dit à l'étudiant ; null quand il peut partir.
export function refusDuFichier(fichier: File): string | null {
  const estPdf = fichier.type === TYPE_PDF || fichier.name.toLowerCase().endsWith(".pdf");
  if (!estPdf) return "Choisissez un fichier PDF.";
  if (fichier.size > TAILLE_MAX_RELEVE_OCTETS) return "Le relevé dépasse 5 Mo.";
  return null;
}

export function enBase64(fichier: File): Promise<string> {
  return new Promise((resoudre, rejeter) => {
    const lecteur = new FileReader();
    lecteur.onload = () => resoudre(String(lecteur.result).split(",")[1] ?? "");
    lecteur.onerror = () => rejeter(lecteur.error);
    lecteur.readAsDataURL(fichier);
  });
}

export const MESSAGE_LECTURE_IMPOSSIBLE =
  "Lecture impossible : vérifiez votre connexion et réessayez.";
