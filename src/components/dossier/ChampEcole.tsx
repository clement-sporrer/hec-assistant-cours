import { ECOLE } from "@/data/marque/ecole";

// L'école de l'étudiant. Une seule est disponible aujourd'hui : elle est montrée, pas proposée au choix,
// car le dire vaut mieux que de cacher la question : Credo n'est pas l'outil d'une école.
export function ChampEcole() {
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-foreground">École</p>
      <p className="tuile flex-row! w-fit px-4! py-2.5!">
        <span className="font-semibold text-primary">{ECOLE.nom}</span>
      </p>
      <p className="text-xs text-muted-foreground">Seule école disponible pour l'instant.</p>
    </div>
  );
}
