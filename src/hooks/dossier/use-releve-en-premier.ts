import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  lireDossierDuReleve,
  lireReleve,
  type ResultatDossierReleve,
} from "@/lib/fonctions/releve.functions";
import {
  enBase64,
  MESSAGE_LECTURE_IMPOSSIBLE,
  refusDuFichier,
} from "@/lib/fichiers/fichier-releve";
import type { EtatImport } from "@/hooks/dossier/use-import-releve";

export type DossierLu = Extract<ResultatDossierReleve, { statut: "lu" }>;

// Première question de l'accueil : le relevé remplit programme, année d'admission et cours faits.
// Quand le programme ne se lit pas, le fichier attend dans l'onglet (jamais ailleurs) que l'étudiant le choisisse.
export function useReleveEnPremier(onDossier: (dossier: DossierLu) => void) {
  const lireDossier = useServerFn(lireDossierDuReleve);
  const lireCours = useServerFn(lireReleve);
  const [etat, setEtat] = useState<EtatImport>({ etape: "attente" });
  const enAttente = useRef<string | null>(null);

  async function importer(fichier: File) {
    const refus = refusDuFichier(fichier);
    if (refus) return setEtat({ etape: "erreur", message: refus });
    setEtat({ etape: "lecture", nomFichier: fichier.name });
    try {
      const contenu_base64 = await enBase64(fichier);
      const resultat = await lireDossier({ data: { contenu_base64 } });
      if (resultat.statut === "erreur")
        return setEtat({ etape: "erreur", message: resultat.message });
      enAttente.current = resultat.programme === null ? contenu_base64 : null;
      setEtat({ etape: "lu", nomFichier: fichier.name, nombreCours: resultat.cours_ids.length });
      onDossier(resultat);
    } catch {
      setEtat({ etape: "erreur", message: MESSAGE_LECTURE_IMPOSSIBLE });
    }
  }

  // Une fois le programme choisi à la main : les cours du relevé en attente. Vide si rien n'attend ou si la
  // lecture échoue ; l'étudiant coche alors ses cours à la question suivante.
  async function coursEnAttente(programme: string, annee_admission: number | null) {
    const contenu_base64 = enAttente.current;
    if (!contenu_base64) return [];
    enAttente.current = null;
    try {
      const resultat = await lireCours({ data: { contenu_base64, programme, annee_admission } });
      return resultat.statut === "lu" ? resultat.cours_ids : [];
    } catch {
      return [];
    }
  }

  return { etat, importer, coursEnAttente };
}
