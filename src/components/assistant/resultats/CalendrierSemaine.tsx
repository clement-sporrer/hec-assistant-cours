import type { CoursPropose } from "@/domain/recommandation";
import { JOURS_OUVRES } from "@/data/creneaux";
import { PAS_REPERES, plageHoraire, teinteCours } from "@/lib/scenario-affichage";

const PIXELS_PAR_HEURE = 32;

const enHeures = (hhmm: string) => Number(hhmm.slice(0, 2)) + Number(hhmm.slice(3, 5)) / 60;

// Vue semaine de 8 h à 22 h : chaque séance est un bloc à sa place, une teinte par cours.
// Un clic sur un bloc ouvre la fiche du cours ; au clavier, la liste des cours y mène aussi.
export function CalendrierSemaine({
  cours,
  onOuvrir,
}: {
  cours: CoursPropose[];
  // Absent pour la version imprimée : les blocs ne sont alors pas cliquables.
  onOuvrir?: (cours: CoursPropose) => void;
}) {
  const { debut: heureDebut, fin: heureFin } = plageHoraire(cours.flatMap((c) => c.seances));
  const heuresReperes = Array.from(
    { length: (heureFin - heureDebut) / PAS_REPERES + 1 },
    (_, i) => heureDebut + i * PAS_REPERES,
  );
  const position = (hhmm: string) => (enHeures(hhmm) - heureDebut) * PIXELS_PAR_HEURE;
  const hauteur = (heureFin - heureDebut) * PIXELS_PAR_HEURE;
  return (
    <div className="grid grid-cols-[2.5rem_repeat(5,minmax(0,1fr))] text-xs" aria-hidden>
      <span />
      {JOURS_OUVRES.map((j) => (
        <span
          key={j.iso}
          className="pb-2 text-center font-semibold uppercase tracking-wide text-muted-foreground"
        >
          {j.court}
        </span>
      ))}
      <div className="relative" style={{ height: hauteur }}>
        {heuresReperes.map((h) => (
          <span
            key={h}
            className="chiffres absolute right-2 -translate-y-1/2 text-muted-foreground"
            style={{ top: (h - heureDebut) * PIXELS_PAR_HEURE }}
          >
            {h} h
          </span>
        ))}
      </div>
      {JOURS_OUVRES.map((jour) => (
        <div key={jour.iso} className="relative border-l border-border" style={{ height: hauteur }}>
          {heuresReperes.map((h) => (
            <span
              key={h}
              className="absolute inset-x-0 border-t border-dashed border-border"
              style={{ top: (h - heureDebut) * PIXELS_PAR_HEURE }}
            />
          ))}
          {cours.flatMap((c, index) =>
            c.seances
              .filter((s) => s.jour_iso === jour.iso)
              .map((s) => (
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={!onOuvrir}
                  onClick={() => onOuvrir?.(c)}
                  key={`${c.id}-${s.debut}`}
                  className={`${c.alerte_report ? "bloc-cours-rare" : "bloc-cours"} absolute inset-x-1 flex flex-col items-start justify-start overflow-hidden rounded-md px-1.5 py-1 text-left enabled:cursor-pointer enabled:hover:brightness-95`}
                  style={{
                    ["--teinte" as string]: teinteCours(index),
                    top: position(s.debut),
                    height: position(s.fin) - position(s.debut),
                  }}
                >
                  <span className="chiffres block font-semibold">
                    {c.code}
                    {c.alerte_report && (
                      <span title={c.alerte_report} aria-label={c.alerte_report}>
                        {" "}
                        · 1 fois l'an
                      </span>
                    )}
                  </span>
                  <span className="hidden leading-tight sm:line-clamp-2">{c.titre}</span>
                  <span className="chiffres mt-0.5 hidden opacity-80 md:block">
                    {s.debut} à {s.fin}
                  </span>
                </button>
              )),
          )}
        </div>
      ))}
    </div>
  );
}
