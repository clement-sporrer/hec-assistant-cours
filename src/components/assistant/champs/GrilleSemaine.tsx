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
  a_eviter: "bg-eviter border-input text-foreground",
  indisponible: "bg-indispo border-indispo text-indispo-foreground",
};

const LIBELLE_CASE: Record<EtatCase, string> = {
  libre: "Libre",
  a_eviter: "À éviter",
  indisponible: "Indisponible",
};

// Ce que le moteur fait de chaque état, dit sous la grille : la couleur seule a trompé des testeurs.
const EFFET_CASE: Record<EtatCase, string> = {
  libre: "un cours peut y être placé",
  a_eviter: "un cours seulement s'il n'y a pas mieux",
  indisponible: "jamais de cours",
};

// Écrit dans la case, en plus de la couleur ; une case libre reste vide.
const MOT_CASE: Record<EtatCase, string> = {
  libre: "",
  a_eviter: "Éviter",
  indisponible: "Indispo",
};

function IconeCase({ etat }: { etat: EtatCase }) {
  if (etat === "a_eviter") return <Clock className="h-4 w-4" aria-hidden />;
  if (etat === "indisponible") return <Ban className="h-4 w-4" aria-hidden />;
  return null;
}

function Legende() {
  return (
    <ul className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-3 sm:gap-4">
      {(["libre", "a_eviter", "indisponible"] as const).map((etat) => (
        <li key={etat} className="flex items-start gap-2">
          <span
            className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border ${STYLE_CASE[etat]}`}
          >
            <IconeCase etat={etat} />
          </span>
          <span>
            <span className="font-semibold text-foreground">{LIBELLE_CASE[etat]}</span> :{" "}
            {EFFET_CASE[etat]}
          </span>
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
    <div className="space-y-5">
      <div className="grid grid-cols-[auto_repeat(5,minmax(0,1fr))] gap-1 sm:gap-2">
        <span />
        {JOURS_OUVRES.map((j) => (
          <span
            key={j.iso}
            className="pb-1 text-center text-[0.8125rem] font-semibold text-primary"
          >
            <span className="sm:hidden">{j.court}</span>
            <span className="hidden sm:inline">{j.long}</span>
          </span>
        ))}
        {CRENEAUX.map((creneau) => (
          <div key={creneau.id} className="contents">
            <span className="flex max-w-14 flex-col justify-center pr-1 text-[0.6875rem] leading-tight sm:max-w-none sm:pr-3 sm:text-sm">
              <span className="font-semibold text-foreground">{creneau.libelle}</span>
              <span className="hidden text-xs text-muted-foreground sm:block">
                {creneau.horaire}
              </span>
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
                  className={`flex h-14 flex-col items-center justify-center gap-0.5 rounded-lg border text-xs font-semibold transition-[background,border-color,transform] duration-100 active:scale-[0.94] sm:h-16 ${STYLE_CASE[etat]}`}
                >
                  <IconeCase etat={etat} />
                  <span className="hidden sm:block">{MOT_CASE[etat]}</span>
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
