import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { TAILLE_CSV_MAX, type ApercuHoraires } from "@/domain/horaires";
import {
  obtenirEtatHoraires,
  previsualiserHoraires,
  publierHoraires,
  retirerHoraires,
  type EtatHoraires,
} from "@/lib/direction.functions";
import { useActionDirection } from "@/hooks/use-action-direction";

const ERREUR_TAILLE = `Fichier trop lourd : ${TAILLE_CSV_MAX / 1000} Ko au plus.`;

// Import des horaires : lire le fichier, montrer l'aperçu, publier les sessions cochées.
export function useHorairesDirection() {
  const obtenirEtat = useServerFn(obtenirEtatHoraires);
  const previsualiser = useServerFn(previsualiserHoraires);
  const publier = useServerFn(publierHoraires);
  const retirer = useServerFn(retirerHoraires);
  const [etat, setEtat] = useState<EtatHoraires | null>(null);
  const [csv, setCsv] = useState<string | null>(null);
  const [apercu, setApercu] = useState<ApercuHoraires | null>(null);
  const [choisies, setChoisies] = useState<string[]>([]);
  const { erreur, setErreur, estOccupe, executer } = useActionDirection();

  useEffect(() => {
    void executer(() => obtenirEtat(), setEtat);
  }, [obtenirEtat, executer]);

  async function choisirFichier(fichier: File) {
    setApercu(null);
    if (fichier.size > TAILLE_CSV_MAX) return setErreur(ERREUR_TAILLE);
    const texte = await fichier.text();
    setCsv(texte);
    await executer(
      () => previsualiser({ data: { csv: texte } }),
      (donnees) => {
        setApercu(donnees);
        setChoisies(donnees.sessions.map((session) => session.session_id));
      },
    );
  }

  const basculer = (id: string) =>
    setChoisies((actuelles) =>
      actuelles.includes(id) ? actuelles.filter((autre) => autre !== id) : [...actuelles, id],
    );

  const publierChoisies = () =>
    csv &&
    executer(
      () => publier({ data: { csv, sessions: choisies } }),
      (donnees) => {
        setEtat(donnees);
        setApercu(null);
        setCsv(null);
      },
    );

  return {
    etat,
    apercu,
    choisies,
    erreur,
    estOccupe,
    choisirFichier,
    basculer,
    publier: publierChoisies,
    retirer: (id: string) => executer(() => retirer({ data: { session_id: id } }), setEtat),
  };
}
