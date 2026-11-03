import { ANNEES_ADMISSION_PROPOSEES } from "@/data/programmes";
import {
  avecParcours,
  parcoursAffiche,
  type Brouillon,
} from "@/components/assistant/etapes/brouillon";
import { Champ } from "@/components/assistant/etapes/Champ";
import { Segmente } from "@/components/assistant/champs/Segmente";

// Ce que chaque parcours de la M. Sc. IA change pour l'étudiant, dit au moment du choix.
const PRECISION_PARCOURS: Record<string, string> = {
  Mémoire: "Recherche encadrée, peu de cours à option.",
  "Projet supervisé": "Projet appliqué, davantage de cours à option.",
};

export function ChampAdmission({
  parcours,
  brouillon,
  set,
}: {
  parcours: string[];
  brouillon: Brouillon;
  set: (b: Partial<Brouillon>) => void;
}) {
  const choisi = parcoursAffiche(brouillon);
  return (
    <div className="space-y-8">
      <Champ titre="Année d'admission" aide="Elle fixe les règles de votre programme.">
        <label className="block max-w-xs">
          <span className="sr-only">Année d'admission</span>
          <select
            className="field"
            value={brouillon.annee_admission ?? ""}
            onChange={(e) =>
              set({ annee_admission: e.target.value === "" ? null : Number(e.target.value) })
            }
          >
            <option value="">Choisir une année</option>
            {ANNEES_ADMISSION_PROPOSEES.map((annee) => (
              <option key={annee} value={annee}>
                {annee}
              </option>
            ))}
          </select>
        </label>
      </Champ>

      {parcours.length > 1 && (
        <Champ
          titre="Parcours"
          aide={(choisi && PRECISION_PARCOURS[choisi]) ?? "Celui de votre lettre d'admission."}
        >
          <Segmente
            label="Parcours"
            options={parcours.map((p) => ({ valeur: p, libelle: p }))}
            valeur={choisi}
            onChange={(nom) => set(avecParcours(brouillon, nom))}
          />
        </Champ>
      )}
    </div>
  );
}
