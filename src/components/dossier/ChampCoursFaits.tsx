import { useState } from "react";
import type { Referentiel } from "@/domain/etudiant/recommandation";
import type { Brouillon } from "@/lib/fichiers/brouillon";
import { ImportReleve } from "@/components/assistant/champs/releve/ImportReleve";
import { ListeCoursFaits } from "@/components/assistant/champs/ListeCoursFaits";
import { Squelette } from "@/components/mise-en-page/Squelette";
import { surToucheGroupe, tabIndexItinerant } from "@/lib/interaction/navigation-fleches";

type Maniere = "releve" | "cocher" | "debut";

// Trois manières de dire ce qu'on a fait, de même poids : le relevé, cocher soi-même, ou commencer le programme.
const MANIERES: readonly [Maniere, string, string][] = [
  ["releve", "Importer mon relevé", "Le PDF de votre dossier étudiant, lu puis oublié."],
  ["cocher", "Cocher mes cours", "Dans la liste de votre programme."],
  ["debut", "Je commence le programme", "Aucun cours fait pour l'instant."],
];

const maniereInitiale = (brouillon: Brouillon): Maniere | null =>
  brouillon.est_sans_releve || brouillon.cours_reussis.length > 0 ? "cocher" : null;

export function ChampCoursFaits({
  referentiel,
  estReferentielPret,
  brouillon,
  set,
  ajouterCoursFaits,
}: {
  referentiel: Referentiel;
  estReferentielPret: boolean;
  brouillon: Brouillon;
  set: (b: Partial<Brouillon>) => void;
  ajouterCoursFaits: (ids: string[]) => void;
}) {
  const [maniere, setManiere] = useState<Maniere | null>(() => maniereInitiale(brouillon));
  const choisir = (m: Maniere) => {
    setManiere(m);
    if (m === "debut") set({ cours_reussis: [], est_sans_releve: false });
    if (m === "cocher") set({ est_sans_releve: true });
  };
  // Un relevé où rien n'est reconnu ouvre la liste à cocher, au lieu de renvoyer l'étudiant ailleurs.
  const recevoirReleve = (ids: string[]) => {
    if (ids.length === 0) return choisir("cocher");
    ajouterCoursFaits(ids);
  };
  // Après un import, la liste sert à vérifier ce que le relevé a coché.
  const estListeVisible =
    maniere === "cocher" || (maniere === "releve" && brouillon.cours_reussis.length > 0);

  return (
    <div className="space-y-5">
      <div
        role="radiogroup"
        aria-label="Vos cours déjà faits"
        onKeyDown={surToucheGroupe}
        className="grid gap-3 sm:grid-cols-3"
      >
        {MANIERES.map(([valeur, titre, aide], i) => (
          <button
            key={valeur}
            type="button"
            role="radio"
            aria-checked={maniere === valeur}
            tabIndex={tabIndexItinerant(
              i,
              MANIERES.findIndex(([v]) => v === maniere),
            )}
            onClick={() => choisir(valeur)}
            className="tuile"
          >
            <span className="font-semibold text-primary">{titre}</span>
            <span className="text-sm text-muted-foreground">{aide}</span>
          </button>
        ))}
      </div>

      {maniere === "releve" && (
        <ImportReleve
          programme={brouillon.programme}
          anneeAdmission={brouillon.annee_admission}
          onCoursReconnus={recevoirReleve}
        />
      )}
      {maniere === "debut" && (
        <p className="text-sm text-muted-foreground">
          Rien à cocher. Vous pourrez ajouter vos cours plus tard, dans « Mon dossier ».
        </p>
      )}
      {estListeVisible && !estReferentielPret && (
        <Squelette message="Chargement des cours du programme…" lignes={5} />
      )}
      {estListeVisible && estReferentielPret && (
        <ListeCoursFaits
          cours={referentiel.cours}
          programme={brouillon.programme}
          cheminement={brouillon.cheminement}
          coursFaits={brouillon.cours_reussis}
          onChange={(cours_reussis) => set({ cours_reussis })}
        />
      )}
    </div>
  );
}
