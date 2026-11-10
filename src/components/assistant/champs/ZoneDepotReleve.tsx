import { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, FileUp, Loader2 } from "lucide-react";
import type { EtatImport } from "@/hooks/use-import-releve";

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

// Dépôt du relevé PDF, par clic ou par glisser-déposer, avec l'état de sa lecture. Présentation seulement.
export function ZoneDepotReleve({
  etat,
  aide,
  onFichier,
}: {
  etat: EtatImport;
  aide: string;
  onFichier: (fichier: File) => void;
}) {
  const champ = useRef<HTMLInputElement>(null);
  const [estSurvole, setEstSurvole] = useState(false);
  const choisir = (fichier: File | undefined) => fichier && onFichier(fichier);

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
        <FileUp className="h-5 w-5 shrink-0 text-accent-strong" aria-hidden />
        <span>
          <span className="block font-semibold text-primary">Importer mon relevé de notes</span>
          <span className="block text-sm text-muted-foreground">{aide}</span>
        </span>
      </button>
      <Message etat={etat} />
    </div>
  );
}
