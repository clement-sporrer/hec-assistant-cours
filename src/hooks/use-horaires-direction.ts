import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { TAILLE_CSV_MAX, type ApercuHoraires } from "@/domain/horaires";
import {
  obtenirEtatHoraires,
  previsualiserHoraires,
  publierHoraires,
  retirerHoraires,
  type EtatHoraires,
  type Resultat,
} from "@/lib/direction.functions";

const ERREUR_RESEAU = "Impossible de joindre le serveur.";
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
  const [erreur, setErreur] = useState<string | null>(null);
  const [estOccupe, setEstOccupe] = useState(false);

  async function executer<T>(action: () => Promise<Resultat<T>>, suite: (donnees: T) => void) {
    setEstOccupe(true);
    setErreur(null);
    try {
      const resultat = await action();
      if (resultat.estReussi) suite(resultat.donnees);
      else setErreur(resultat.message);
    } catch {
      setErreur(ERREUR_RESEAU);
    } finally {
      setEstOccupe(false);
    }
  }

  useEffect(() => {
    void executer(() => obtenirEtat(), setEtat);
  }, [obtenirEtat]);

  async function choisirFichier(fichier: File) {
    setApercu(null);
    if (fichier.size > TAILLE_CSV_MAX) return setErreur(ERREUR_TAILLE);
    const texte = await fichier.text();
    setCsv(texte);
    await executer(
      () => previsualiser({ data: { csv: texte } }),
      (donnees) => {
        setApercu(donnees);
        setChoisies(donnees.sessions.map((s) => s.session_id));
      },
    );
  }

  const basculer = (id: string) =>
    setChoisies((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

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
