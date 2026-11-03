import { ECOLE, ECOLES_DISPONIBLES } from "@/data/ecole";

// L'école de l'étudiant. Une seule est disponible aujourd'hui : elle est choisie d'office, et le dire
// vaut mieux que de cacher la question, car Credo n'est pas l'outil d'une école.
export function ChampEcole() {
  return (
    <div className="space-y-2">
      <p id="champ-ecole" className="text-sm font-semibold text-foreground">
        École
      </p>
      <div role="radiogroup" aria-labelledby="champ-ecole" className="flex flex-wrap gap-2">
        {ECOLES_DISPONIBLES.map((e) => (
          <button
            key={e.nom}
            type="button"
            role="radio"
            aria-checked={e.nom === ECOLE.nom}
            className="tuile flex-row! px-4! py-2.5!"
          >
            <span className="font-semibold text-primary">{e.nom}</span>
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">Seule école disponible pour l'instant.</p>
    </div>
  );
}
