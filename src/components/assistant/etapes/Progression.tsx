import { Check } from "lucide-react";
import { ETAPES } from "@/data/etapes";

// Indique où l'on en est. Une étape franchie reste cliquable ; une fois le dossier complet, toutes le sont.
export function Progression({
  courante,
  estDossierComplet,
  onAller,
}: {
  courante: number;
  estDossierComplet: boolean;
  onAller: (i: number) => void;
}) {
  return (
    <ol className="flex items-center gap-2 text-sm" aria-label="Étapes">
      {ETAPES.map(({ nom }, i) => {
        const estFaite = i < courante;
        const estCourante = i === courante;
        return (
          <li key={nom} className="flex flex-1 items-center gap-2">
            <button
              type="button"
              disabled={estCourante || (!estFaite && !estDossierComplet)}
              onClick={() => onAller(i)}
              aria-current={estCourante ? "step" : undefined}
              className="flex items-center gap-2 disabled:cursor-default"
            >
              <span
                className={`chiffres grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                  estCourante
                    ? "bg-primary text-primary-foreground"
                    : estFaite
                      ? "bg-accent-soft text-accent-strong"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {estFaite ? <Check className="h-3.5 w-3.5" aria-hidden /> : i + 1}
              </span>
              <span
                className={`hidden whitespace-nowrap sm:inline ${estCourante ? "font-semibold text-primary" : "text-muted-foreground"}`}
              >
                {nom}
              </span>
            </button>
            {i < ETAPES.length - 1 && <span className="h-px flex-1 bg-border" aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}
