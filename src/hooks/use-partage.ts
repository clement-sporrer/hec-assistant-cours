import { useState } from "react";
import { track } from "@vercel/analytics";
import { HAUTEUR_IMAGE, LARGEUR_IMAGE } from "@/lib/image-horaire";

const TYPE_IMAGE = "image/png";
const NOM_FICHIER = "mon-horaire.png";
// Événement anonyme : seul le moyen de partage est compté, jamais le contenu de l'horaire.
const EVENEMENT_PARTAGE = "partage_horaire";

export type MoyenPartage = "natif" | "telechargement" | "copie" | "whatsapp" | "courriel" | "gmail";
export type EtatPartage =
  | { etape: "attente" }
  | { etape: "ouvert" }
  | { etape: "fait"; message: string }
  | { etape: "echec"; message: string };

// Dessine le SVG dans un canevas et en tire un PNG : aucune bibliothèque, aucun envoi au serveur.
function enPng(svg: string): Promise<Blob> {
  return new Promise((resoudre, rejeter) => {
    const image = new Image();
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    image.onload = () => {
      URL.revokeObjectURL(url);
      const canevas = document.createElement("canvas");
      canevas.width = LARGEUR_IMAGE;
      canevas.height = HAUTEUR_IMAGE;
      const contexte = canevas.getContext("2d");
      if (!contexte) return rejeter(new Error("Canevas indisponible dans ce navigateur."));
      contexte.drawImage(image, 0, 0);
      canevas.toBlob(
        (blob) => (blob ? resoudre(blob) : rejeter(new Error("Image de l'horaire non produite."))),
        TYPE_IMAGE,
      );
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      rejeter(new Error("Image de l'horaire illisible par ce navigateur."));
    };
    image.src = url;
  });
}

const estAnnulation = (erreur: unknown) =>
  erreur instanceof DOMException && erreur.name === "AbortError";

// Partager l'horaire : la feuille de partage du téléphone quand elle accepte une image (WhatsApp, Instagram,
// Messages, courriel), sinon un choix sur place (télécharger, copier, liens d'envoi).
export function usePartage(svg: string, titre: string, message: string) {
  const [etat, setEtat] = useState<EtatPartage>({ etape: "attente" });
  const compter = (moyen: MoyenPartage) => track(EVENEMENT_PARTAGE, { moyen });
  const echec = (erreur: unknown) =>
    setEtat({
      etape: "echec",
      message: erreur instanceof Error ? erreur.message : "Partage impossible dans ce navigateur.",
    });

  async function partager() {
    try {
      const fichier = new File([await enPng(svg)], NOM_FICHIER, { type: TYPE_IMAGE });
      if (!navigator.canShare?.({ files: [fichier] })) return setEtat({ etape: "ouvert" });
      await navigator.share({ files: [fichier], title: titre, text: message });
      compter("natif");
      setEtat({ etape: "fait", message: "Horaire partagé." });
    } catch (erreur) {
      // L'étudiant a refermé la feuille de partage : rien à signaler.
      if (estAnnulation(erreur)) return;
      echec(erreur);
    }
  }

  async function telecharger() {
    try {
      const url = URL.createObjectURL(await enPng(svg));
      const lien = document.createElement("a");
      lien.href = url;
      lien.download = NOM_FICHIER;
      lien.click();
      URL.revokeObjectURL(url);
      compter("telechargement");
      setEtat({ etape: "fait", message: "Image téléchargée : joignez-la à votre message." });
    } catch (erreur) {
      echec(erreur);
    }
  }

  async function copier() {
    try {
      await navigator.clipboard.write([new ClipboardItem({ [TYPE_IMAGE]: enPng(svg) })]);
      compter("copie");
      setEtat({ etape: "fait", message: "Image copiée : collez-la dans votre conversation." });
    } catch (erreur) {
      echec(erreur);
    }
  }

  return {
    etat,
    partager,
    telecharger,
    copier,
    compter,
    fermer: () => setEtat({ etape: "attente" }),
  };
}
