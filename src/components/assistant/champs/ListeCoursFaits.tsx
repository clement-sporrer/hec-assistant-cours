import { natureCategorie } from "@/domain/catalogue";
import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { Cheminement } from "@/domain/catalogue";
import type { Programme } from "@/domain/etudiant/profil";
import type { CoursReferentiel } from "@/domain/etudiant/recommandation";
import { coursDuProgramme, varianteAnglaise, type CoursAffiche } from "@/lib/cours-du-programme";
import { uneLigneParCours } from "@/data/codes-cours";
import { pluriel } from "@/lib/affichage/scenario-affichage";

// Les obligatoires restent visibles ; le reste se déplie : on coche vite ce que presque tout le monde a fait.
const CATEGORIES_VISIBLES = ["obligatoire_specialisation", "obligatoire_programme"];

function CaseCours({
  cours,
  estCoche,
  onBasculer,
}: {
  cours: CoursReferentiel;
  estCoche: boolean;
  onBasculer: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={estCoche}
      onClick={onBasculer}
      className="tuile flex-row! items-center! gap-3! px-3! py-2.5!"
    >
      <span
        aria-hidden
        className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border ${estCoche ? "border-accent bg-accent text-accent-foreground" : "border-input bg-card"}`}
      >
        {estCoche && <Check className="h-3.5 w-3.5" />}
      </span>
      <span className="min-w-0 text-sm">
        <span className="chiffres font-semibold text-primary">{cours.code}</span>{" "}
        <span className="text-foreground">{cours.titre}</span>
      </span>
    </button>
  );
}

export function ListeCoursFaits({
  cours,
  programme,
  cheminement,
  coursFaits,
  onChange,
}: {
  cours: CoursReferentiel[];
  programme: Programme;
  cheminement: Cheminement | null;
  coursFaits: string[];
  onChange: (ids: string[]) => void;
}) {
  const [estDeplie, setEstDeplie] = useState(false);
  const duProgramme = coursDuProgramme(cours, programme, cheminement);
  const visibles = uneLigneParCours(duProgramme);
  const obligatoires = visibles.filter((c) =>
    CATEGORIES_VISIBLES.includes(natureCategorie(c.categorie)),
  );
  const autres = visibles.filter(
    (c) => !CATEGORIES_VISIBLES.includes(natureCategorie(c.categorie)),
  );
  // Une ligne vaut pour le cours et sa version anglaise : cochée si l'une des deux l'est, décochée ensemble.
  const variante = (c: CoursReferentiel) => varianteAnglaise(c, duProgramme);
  const estFait = (c: CoursReferentiel) =>
    coursFaits.includes(c.id) || coursFaits.includes(variante(c) ?? "");
  const autresCoches = autres.filter(estFait).length;
  const basculer = (c: CoursReferentiel) => {
    if (!estFait(c)) return onChange([...coursFaits, c.id]);
    onChange(coursFaits.filter((x) => x !== c.id && x !== variante(c)));
  };
  const grille = (liste: CoursAffiche[]) => (
    <div className="grid gap-2 sm:grid-cols-2">
      {liste.map((c) => (
        <CaseCours key={c.id} cours={c} estCoche={estFait(c)} onBasculer={() => basculer(c)} />
      ))}
    </div>
  );

  return (
    <div className="space-y-3">
      {grille(obligatoires)}
      <button
        type="button"
        aria-expanded={estDeplie}
        onClick={() => setEstDeplie((e) => !e)}
        className="flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
      >
        <ChevronDown
          className={`h-4 w-4 transition-transform ${estDeplie ? "rotate-180" : ""}`}
          aria-hidden
        />
        Options et autres cours ({autres.length})
        {autresCoches > 0 && ` · ${pluriel(autresCoches, "coché")}`}
      </button>
      {estDeplie && grille(autres)}
    </div>
  );
}
