import { Ban, Clock } from "lucide-react";
import type { Plage } from "@/domain/preferences";
import {
  CRENEAUX,
  definirCase,
  ETAT_SUIVANT,
  etatCase,
  JOURS_OUVRES,
  type EtatCase,
} from "@/data/creneaux";

const STYLE_CASE: Record<EtatCase, string> = {
  libre: "bg-card hover:bg-accent-soft border-border",
  a_eviter: "bg-eviter border-eviter-bord text-warning-foreground",
  indisponible: "bg-indispo border-indispo text-indispo-foreground",
};

const LIBELLE_CASE: Record<EtatCase, string> = {
  libre: "Libre",
  a_eviter: "À éviter",
  indisponible: "Indisponible",
};

function IconeCase({ etat }: { etat: EtatCase }) {
  if (etat === "a_eviter") return <Clock className="h-4 w-4" aria-hidden />;
  if (etat === "indisponible") return <Ban className="h-4 w-4" aria-hidden />;
  return null;
}

function Legende() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
      {(["libre", "a_eviter", "indisponible"] as const).map((etat) => (
        <li key={etat} className="flex items-center gap-2">
          <span className={`grid h-5 w-5 place-items-center rounded-md border ${STYLE_CASE[etat]}`}>
            <IconeCase etat={etat} />
          </span>
          {LIBELLE_CASE[etat]}
        </li>
      ))}
    </ul>
  );
}

// Un clic fait passer une case de libre à « à éviter », puis à « indisponible », puis de nouveau libre.
export function GrilleSemaine({
  plages,
  onChange,
}: {
  plages: Plage[];
  onChange: (p: Plage[]) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[auto_repeat(5,minmax(0,1fr))] gap-1.5 sm:gap-2">
        <span />
        {JOURS_OUVRES.map((j) => (
          <span
            key={j.iso}
            className="pb-1 text-center text-xs font-semibold uppercase tracking-wide text-muted-foreground"
          >
            <abbr title={j.long} className="no-underline">
              {j.court}
            </abbr>
          </span>
        ))}
        {CRENEAUX.map((creneau) => (
          <div key={creneau.id} className="contents">
            <span className="flex flex-col justify-center pr-1 text-xs sm:pr-2">
              <span className="font-semibold text-foreground">{creneau.libelle}</span>
              <span className="hidden text-muted-foreground sm:block">{creneau.horaire}</span>
            </span>
            {JOURS_OUVRES.map((jour) => {
              const etat = etatCase(plages, jour.iso, creneau);
              return (
                <button
                  key={jour.iso}
                  type="button"
                  aria-label={`${jour.long} ${creneau.libelle.toLowerCase()} : ${LIBELLE_CASE[etat]}. Cliquer pour changer.`}
                  onClick={() =>
                    onChange(definirCase(plages, jour.iso, creneau, ETAT_SUIVANT[etat]))
                  }
                  className={`grid h-12 place-items-center rounded-lg border text-xs font-semibold transition-colors sm:h-14 ${STYLE_CASE[etat]}`}
                >
                  <IconeCase etat={etat} />
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <Legende />
    </div>
  );
}
