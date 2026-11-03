import { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, FileUp, Loader2 } from "lucide-react";
import { useImportReleve, type EtatImport } from "@/hooks/use-import-releve";

function Message({ etat }: { etat: EtatImport }) {
  if (etat.etape === "lecture")
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Lecture de {etat.nomFichier}…
      </p>
    );
  if (etat.etape === "lu")
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-accent-strong">
        <CheckCircle2 className="h-4 w-4" aria-hidden />
        {etat.nombreCours === 0
          ? "Aucun cours du programme reconnu dans ce relevé. Cochez-les avec l’option ci-dessous."
          : `${etat.nombreCours} cours reconnus et cochés. Vérifiez la liste ci-dessous.`}
      </p>
    );
  if (etat.etape === "erreur")
    return (
      <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
        <AlertCircle className="h-4 w-4" aria-hidden /> {etat.message}
      </p>
    );
  return null;
}

// Raccourci d'accueil : le relevé coche les cours à la place de l'étudiant, qui garde la main sur la liste.
export function ImportReleve({
  programme,
  anneeAdmission,
  onCoursReconnus,
}: {
  programme: string;
  anneeAdmission: number | null;
  onCoursReconnus: (ids: string[]) => void;
}) {
  const champ = useRef<HTMLInputElement>(null);
  const [estSurvole, setEstSurvole] = useState(false);
  const { etat, importer } = useImportReleve(programme, anneeAdmission, onCoursReconnus);
  const choisir = (fichier: File | undefined) => fichier && void importer(fichier);

  return (
    <div className="space-y-2">
      <input
        ref={champ}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        aria-label="Relevé de notes en PDF"
        onChange={(e) => {
          choisir(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={etat.etape === "lecture"}
        onClick={() => champ.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setEstSurvole(true);
        }}
        onDragLeave={() => setEstSurvole(false)}
        onDrop={(e) => {
          e.preventDefault();
          setEstSurvole(false);
          choisir(e.dataTransfer.files?.[0]);
        }}
        className={`flex w-full items-center gap-4 rounded-xl border-2 border-dashed px-5 py-4 text-left transition-colors ${
          estSurvole ? "border-accent bg-accent-soft" : "border-input bg-card hover:border-accent"
        }`}
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-strong">
          <FileUp className="h-5 w-5" aria-hidden />
        </span>
        <span>
          <span className="block font-semibold text-primary">Importer mon relevé de notes</span>
          <span className="block text-sm text-muted-foreground">
            PDF du dossier étudiant. Lu une fois pour cocher vos cours, jamais conservé.
          </span>
        </span>
      </button>
      <Message etat={etat} />
    </div>
  );
}
