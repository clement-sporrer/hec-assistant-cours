import { useState } from "react";
import { Trash2 } from "lucide-react";

// Une action qu'on ne peut pas défaire demande un second clic, sur place : pas de fenêtre qui interrompt.
export function BoutonConfirme({
  libelle,
  confirmation,
  estOccupe,
  onConfirmer,
}: {
  // Pour les lecteurs d'écran : « Supprimer la règle 60629 exige 60600 ».
  libelle: string;
  // Texte du second bouton : « Supprimer », « Retirer ».
  confirmation: string;
  estOccupe: boolean;
  onConfirmer: () => void;
}) {
  const [estEnAttente, setEstEnAttente] = useState(false);
  if (!estEnAttente)
    return (
      <button
        type="button"
        aria-label={libelle}
        className="rounded p-2 text-muted-foreground hover:text-destructive"
        disabled={estOccupe}
        onClick={() => setEstEnAttente(true)}
      >
        <Trash2 className="h-4 w-4" aria-hidden />
      </button>
    );
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        className="rounded-md bg-destructive px-2.5 py-1 text-xs font-semibold text-primary-foreground disabled:opacity-50"
        disabled={estOccupe}
        onClick={() => {
          setEstEnAttente(false);
          onConfirmer();
        }}
      >
        {confirmation}
      </button>
      <button
        type="button"
        className="text-xs text-muted-foreground underline"
        onClick={() => setEstEnAttente(false)}
      >
        Annuler
      </button>
    </span>
  );
}
