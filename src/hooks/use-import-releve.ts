import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { lireReleve, TAILLE_MAX_RELEVE_OCTETS } from "@/lib/releve.functions";

const TYPE_PDF = "application/pdf";

export type EtatImport =
  | { etape: "attente" }
  | { etape: "lecture"; nomFichier: string }
  | { etape: "lu"; nomFichier: string; nombreCours: number }
  | { etape: "erreur"; message: string };

function enBase64(fichier: File): Promise<string> {
  return new Promise((resoudre, rejeter) => {
    const lecteur = new FileReader();
    lecteur.onload = () => resoudre(String(lecteur.result).split(",")[1] ?? "");
    lecteur.onerror = () => rejeter(lecteur.error);
    lecteur.readAsDataURL(fichier);
  });
}

// Envoie le relevé au serveur et renvoie les cours reconnus ; le fichier n'est conservé nulle part.
export function useImportReleve(
  programme: string,
  annee_admission: number | null,
  onCoursReconnus: (ids: string[]) => void,
) {
  const lire = useServerFn(lireReleve);
  const [etat, setEtat] = useState<EtatImport>({ etape: "attente" });

  async function importer(fichier: File) {
    const estPdf = fichier.type === TYPE_PDF || fichier.name.toLowerCase().endsWith(".pdf");
    if (!estPdf) return setEtat({ etape: "erreur", message: "Choisissez un fichier PDF." });
    if (fichier.size > TAILLE_MAX_RELEVE_OCTETS)
      return setEtat({ etape: "erreur", message: "Le relevé dépasse 5 Mo." });
    setEtat({ etape: "lecture", nomFichier: fichier.name });
    try {
      const resultat = await lire({
        data: { contenu_base64: await enBase64(fichier), programme, annee_admission },
      });
      if (resultat.statut === "erreur")
        return setEtat({ etape: "erreur", message: resultat.message });
      onCoursReconnus(resultat.cours_ids);
      setEtat({ etape: "lu", nomFichier: fichier.name, nombreCours: resultat.cours_ids.length });
    } catch {
      setEtat({
        etape: "erreur",
        message: "Lecture impossible : vérifiez votre connexion et réessayez.",
      });
    }
  }

  return { etat, importer };
}
