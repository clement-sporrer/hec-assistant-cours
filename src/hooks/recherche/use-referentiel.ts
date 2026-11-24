import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useEffetAnnulable } from "@/hooks/commun/use-effet-annulable";
import type { Referentiel } from "@/domain/etudiant/recommandation";
import { estProgrammeIa } from "@/domain/etudiant/profil";
import { estVersionOfficielle } from "@/data/programmes";
import { obtenirReferentiel } from "@/lib/fonctions/recommandation.functions";
import { ERREUR_RESEAU } from "@/lib/erreurs";

// Référentiel du programme choisi, dans la version de l'année d'admission : celui du classeur IA vient avec la page,
// un autre est demandé une fois.
export function useReferentiel(
  referentielIa: Referentiel,
  programme: string,
  annee_admission: number | null,
) {
  const obtenir = useServerFn(obtenirReferentiel);
  const [charges, setCharges] = useState<Record<string, Referentiel>>({});
  const [erreur, setErreur] = useState<string | null>(null);
  const estIa = estProgrammeIa(programme);
  const estClasseur = estIa && !estVersionOfficielle(annee_admission);
  // Hors IA, une seule version existe : l'année ne change pas les cours.
  const cle = estIa ? `${programme}:officielle` : programme;
  const referentiel = estClasseur ? referentielIa : (charges[cle] ?? null);

  useEffetAnnulable(
    (estActuel) => {
      if (estClasseur || charges[cle]) return;
      setErreur(null);
      obtenir({ data: { programme, annee_admission } })
        .then((resultat) => {
          if (!estActuel()) return;
          if (resultat.estDisponible) setCharges((c) => ({ ...c, [cle]: resultat.referentiel }));
          else setErreur(resultat.raison);
        })
        .catch(() => estActuel() && setErreur(ERREUR_RESEAU));
    },
    [obtenir, programme, annee_admission, estClasseur, cle, charges],
  );

  return { referentiel, erreur };
}
