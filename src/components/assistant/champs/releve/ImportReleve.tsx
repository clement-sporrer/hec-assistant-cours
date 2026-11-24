import { useImportReleve } from "@/hooks/dossier/use-import-releve";
import { ZoneDepotReleve } from "@/components/assistant/champs/releve/ZoneDepotReleve";

// Raccourci du dossier : le relevé coche les cours à la place de l'étudiant, qui garde la main sur la liste.
export function ImportReleve({
  programme,
  anneeAdmission,
  onCoursReconnus,
}: {
  programme: string;
  anneeAdmission: number | null;
  onCoursReconnus: (ids: string[]) => void;
}) {
  const { etat, importer } = useImportReleve(programme, anneeAdmission, onCoursReconnus);
  return (
    <ZoneDepotReleve
      etat={etat}
      aide="PDF du dossier étudiant. Lu une fois pour cocher vos cours, jamais conservé."
      onFichier={(fichier) => void importer(fichier)}
    />
  );
}
