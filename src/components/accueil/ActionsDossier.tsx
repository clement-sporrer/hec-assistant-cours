import { useRef, useState } from "react";
import { Download, Trash2, Upload } from "lucide-react";
import type { Brouillon } from "@/components/assistant/etapes/brouillon";
import {
  depuisContenuFichier,
  NOM_FICHIER_DOSSIER,
  versContenuFichier,
} from "@/lib/fichier-dossier";

const ERREUR_FICHIER = "Ce fichier n'est pas un dossier exporté par cet outil.";

// Le dossier reste sur cet appareil : l'étudiant l'emporte dans un fichier, le reprend ailleurs, ou l'efface.
export function ActionsDossier({
  brouillon,
  onImporter,
  onEffacer,
  estImportSeul = false,
}: {
  brouillon: Brouillon;
  onImporter: (brouillon: Brouillon) => void;
  onEffacer: () => void;
  // À la bienvenue, il n'y a rien à exporter ni à effacer : seulement reprendre un dossier existant.
  estImportSeul?: boolean;
}) {
  const champ = useRef<HTMLInputElement>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const exporter = () => {
    const url = URL.createObjectURL(
      new Blob([versContenuFichier(brouillon)], { type: "application/json" }),
    );
    const lien = document.createElement("a");
    lien.href = url;
    lien.download = NOM_FICHIER_DOSSIER;
    lien.click();
    URL.revokeObjectURL(url);
  };
  const importer = async (fichier: File) => {
    const dossier = depuisContenuFichier(await fichier.text());
    if (!dossier) return setErreur(ERREUR_FICHIER);
    setErreur(null);
    onImporter(dossier);
  };

  const champFichier = (
    <input
      ref={champ}
      type="file"
      accept="application/json,.json"
      className="sr-only"
      onChange={(e) => {
        const fichier = e.target.files?.[0];
        if (fichier) void importer(fichier);
        e.target.value = "";
      }}
    />
  );
  if (estImportSeul)
    return (
      <p className="text-sm text-muted-foreground">
        Vous avez exporté votre dossier sur un autre appareil ?{" "}
        <button
          type="button"
          className="-my-3 inline-block py-3 font-semibold text-primary underline"
          onClick={() => champ.current?.click()}
        >
          Le reprendre ici
        </button>
        {champFichier}
        {erreur && (
          <span role="alert" className="block text-destructive">
            {erreur}
          </span>
        )}
      </p>
    );

  return (
    <section className="space-y-2 text-sm" aria-label="Votre dossier sur cet appareil">
      <p className="text-muted-foreground">
        Votre dossier est gardé sur cet appareil seulement : codes de cours et préférences, jamais
        votre relevé. Sur un ordinateur partagé, effacez-le avant de partir.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary" onClick={exporter}>
          <Download className="h-4 w-4" aria-hidden /> Exporter mon dossier
        </button>
        <button type="button" className="btn-secondary" onClick={() => champ.current?.click()}>
          <Upload className="h-4 w-4" aria-hidden /> Importer un dossier
        </button>
        <button type="button" className="btn-secondary" onClick={onEffacer}>
          <Trash2 className="h-4 w-4" aria-hidden /> Effacer mon dossier
        </button>
        {champFichier}
      </div>
      {erreur && (
        <p role="alert" className="text-destructive">
          {erreur}
        </p>
      )}
    </section>
  );
}
