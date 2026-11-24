import type { Preferences } from "@/domain/etudiant/preferences";
import { Champ } from "@/components/assistant/etapes/Champ";
import { Interrupteur } from "@/components/assistant/champs/Interrupteur";

const AU_CHOIX = "";

// Deux précisions sur le nombre de cours, rarement utiles : elles vivent dans « Affiner », pas sur l'écran principal.
export function PrecisionsNombre({
  preferences,
  setPreferences,
}: {
  preferences: Preferences;
  setPreferences: (p: Partial<Preferences>) => void;
}) {
  const { nombre_cours, nombre_obligatoires } = preferences;
  return (
    <Champ
      titre="Nombre de cours"
      aide="Sans précision, Credo place autant d'obligatoires que possible."
    >
      <label className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-foreground">
        Cours obligatoires
        <select
          className="field w-auto"
          value={nombre_obligatoires ?? AU_CHOIX}
          onChange={(e) =>
            setPreferences({
              nombre_obligatoires: e.target.value === AU_CHOIX ? null : Number(e.target.value),
            })
          }
        >
          <option value={AU_CHOIX}>autant que possible</option>
          {Array.from({ length: nombre_cours.valeur + 1 }, (_, n) => (
            <option key={n} value={n}>
              exactement {n}
            </option>
          ))}
        </select>
      </label>
      <div className="max-w-md">
        <Interrupteur
          libelle={`Exactement ${nombre_cours.valeur} cours, pas moins`}
          aide="Sinon, Credo peut en proposer moins et dit pourquoi."
          valeur={nombre_cours.imperatif}
          onChange={(imperatif) => setPreferences({ nombre_cours: { ...nombre_cours, imperatif } })}
        />
      </div>
    </Champ>
  );
}
