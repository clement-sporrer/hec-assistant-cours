import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { lireReleve } from "@/lib/fonctions/releve.functions";
import {
  enBase64,
  MESSAGE_LECTURE_IMPOSSIBLE,
  refusDuFichier,
} from "@/lib/fichiers/fichier-releve";

export type EtatImport =
  | { etape: "attente" }
  | { etape: "lecture"; nomFichier: string }
  | { etape: "lu"; nomFichier: string; nombreCours: number }
  | { etape: "erreur"; message: string };

// Envoie le relevé au serveur et renvoie les cours reconnus ; le fichier n'est conservé nulle part.
export function useImportReleve(
  programme: string,
  annee_admission: number | null,
  onCoursReconnus: (ids: string[]) => void,
) {
  const lire = useServerFn(lireReleve);
  const [etat, setEtat] = useState<EtatImport>({ etape: "attente" });

  async function importer(fichier: File) {
    const refus = refusDuFichier(fichier);
    if (refus) return setEtat({ etape: "erreur", message: refus });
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
      setEtat({ etape: "erreur", message: MESSAGE_LECTURE_IMPOSSIBLE });
    }
  }

  return { etat, importer };
}
