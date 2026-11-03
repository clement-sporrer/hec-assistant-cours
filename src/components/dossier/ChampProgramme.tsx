import type { ChoixProgramme as Programme } from "@/domain/programmes";
import type { Brouillon } from "@/components/assistant/etapes/brouillon";
import { ChoixProgramme } from "@/components/assistant/champs/ChoixProgramme";

// Un autre programme : son parcours, ses réglages et ses cours faits ne valent plus.
const DOSSIER_VIDE: Partial<Brouillon> = {
  cheminement: null,
  parcours: null,
  saison_entree: null,
  est_preparation_exigee: false,
  cours_reussis: [],
  est_sans_releve: false,
};

export function ChampProgramme({
  programmes,
  brouillon,
  set,
  estRechercheOuverte = false,
  onChoisi,
}: {
  programmes: Programme[];
  brouillon: Brouillon;
  set: (b: Partial<Brouillon>) => void;
  estRechercheOuverte?: boolean;
  // Prévenu à chaque choix, même du programme déjà en place (la bienvenue attend un vrai choix).
  onChoisi?: () => void;
}) {
  return (
    <ChoixProgramme
      programmes={programmes}
      valeur={brouillon.programme}
      estRechercheOuverte={estRechercheOuverte}
      onChange={(programme) => {
        onChoisi?.();
        if (programme !== brouillon.programme) set({ ...DOSSIER_VIDE, programme });
      }}
    />
  );
}
