import type { CSSProperties } from "react";
import type { Plage } from "@/domain/preferences";
import type { CoursPropose } from "@/domain/recommandation";
import { JOURS_OUVRES } from "@/data/creneaux";
import { PAS_REPERES, plageCadree, teinteCours } from "@/lib/scenario-affichage";

const enHeures = (hhmm: string) => Number(hhmm.slice(0, 2)) + Number(hhmm.slice(3, 5)) / 60;

// Décalage entre deux blocs qui se posent, pour que la semaine se remplisse de gauche à droite.
const DELAI_ENTREE_MS = 45;

const LIBELLE_PLAGE: Record<Plage["niveau"], string> = {
  indisponible: "Indisponible",
  a_eviter: "À éviter",
};

// La semaine, pièce maîtresse de l'écran : cadrée sur les heures de cours, chaque séance à sa place, et derrière
// elles ce que l'étudiant a dit de sa semaine (indisponible, à éviter). On voit que l'horaire respecte ses limites.
// Un clic sur un bloc ouvre la fiche du cours ; au clavier, la liste des cours y mène aussi.
export function CalendrierSemaine({
  cours,
  plages = [],
  onOuvrir,
}: {
  cours: CoursPropose[];
  // Ce que l'étudiant a dit de sa semaine, dessiné derrière les cours.
  plages?: Plage[];
  // Absent pour la version imprimée : les blocs ne sont alors pas cliquables.
  onOuvrir?: (cours: CoursPropose) => void;
}) {
  const { debut: heureDebut, fin: heureFin } = plageCadree(cours.flatMap((c) => c.seances));
  const heuresReperes = Array.from(
    { length: (heureFin - heureDebut) / PAS_REPERES + 1 },
    (_, i) => heureDebut + i * PAS_REPERES,
  );
  // Tout se mesure en heures : la hauteur d'une heure (--heure) change avec l'écran, pas le calcul.
  const enHauteur = (heures: number) => `calc(var(--heure) * ${heures})`;
  const borner = (heures: number) => Math.min(heureFin, Math.max(heureDebut, heures));
  const hauteur = enHauteur(heureFin - heureDebut);
  const joursAvecCours = new Set(cours.flatMap((c) => c.seances.map((s) => s.jour_iso)));

  return (
    <div
      className="grid grid-cols-[2rem_repeat(5,minmax(0,1fr))] text-xs [--heure:2.5rem] sm:grid-cols-[2.75rem_repeat(5,minmax(0,1fr))] sm:[--heure:3.25rem] print:[--heure:2.25rem]"
      aria-hidden
    >
      <span />
      {JOURS_OUVRES.map((j) => (
        <span
          key={j.iso}
          className={`pb-2.5 text-center text-[0.8125rem] font-semibold ${
            joursAvecCours.has(j.iso) ? "text-primary" : "text-muted-foreground"
          }`}
        >
          <span className="sm:hidden">{j.court}</span>
          <span className="hidden sm:inline">{j.long}</span>
        </span>
      ))}
      <div className="relative" style={{ height: hauteur }}>
        {heuresReperes.map((h) => (
          <span
            key={h}
            className="chiffres absolute right-1.5 -translate-y-1/2 text-muted-foreground sm:right-2.5"
            style={{ top: enHauteur(h - heureDebut) }}
          >
            {h} h
          </span>
        ))}
      </div>
      {JOURS_OUVRES.map((jour) => (
        <div
          key={jour.iso}
          className="relative border-l border-border last:border-r"
          style={{ height: hauteur }}
        >
          {heuresReperes.map((h) => (
            <span
              key={h}
              className="absolute inset-x-0 border-t border-border"
              style={{ top: enHauteur(h - heureDebut) }}
            />
          ))}
          {plages
            .filter((p) => p.jour_iso === jour.iso)
            .map((p) => {
              const haut = borner(enHeures(p.debut));
              const bas = borner(enHeures(p.fin));
              if (bas <= haut) return null;
              return (
                <span
                  key={`${p.debut}-${p.niveau}`}
                  title={LIBELLE_PLAGE[p.niveau]}
                  className={`absolute inset-x-0 print:hidden ${
                    p.niveau === "indisponible" ? "bande-indisponible" : "bg-eviter/45"
                  }`}
                  style={{ top: enHauteur(haut - heureDebut), height: enHauteur(bas - haut) }}
                />
              );
            })}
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
                  className={`${c.alerte_report ? "bloc-cours-rare" : "bloc-cours"} bloc-pose absolute inset-x-0.5 flex flex-col items-start justify-start overflow-hidden rounded-md px-1.5 py-1.5 text-left sm:inset-x-1 sm:rounded-lg sm:px-2.5 sm:py-2`}
                  style={
                    {
                      "--teinte": teinteCours(index),
                      "--delai": `${index * DELAI_ENTREE_MS}ms`,
                      top: enHauteur(enHeures(s.debut) - heureDebut),
                      height: enHauteur(enHeures(s.fin) - enHeures(s.debut)),
                    } as CSSProperties
                  }
                >
                  <span className="chiffres block text-[0.8125rem] font-bold leading-tight sm:text-sm">
                    {c.code}
                  </span>
                  {c.alerte_report && (
                    <span
                      className="block text-[0.6875rem] font-semibold leading-tight"
                      title={c.alerte_report}
                    >
                      1 fois l'an
                    </span>
                  )}
                  <span className="mt-0.5 hidden leading-snug sm:line-clamp-3">{c.titre}</span>
                  <span className="chiffres mt-auto block pt-1 text-[0.6875rem] leading-tight opacity-80 sm:text-xs">
                    {s.debut}
                    <span className="hidden sm:inline"> à {s.fin}</span>
                  </span>
                </button>
              )),
          )}
        </div>
      ))}
    </div>
  );
}

// Ce que dessinent les fonds du calendrier, dit sous la semaine. Rien si aucune limite n'y apparaît.
export function LegendeSemaine({ cours, plages }: { cours: CoursPropose[]; plages: Plage[] }) {
  const { debut, fin } = plageCadree(cours.flatMap((c) => c.seances));
  // Seules les limites qui tombent dans les heures montrées ont un fond à expliquer.
  const estVisible = (p: Plage) => enHeures(p.debut) < fin && enHeures(p.fin) > debut;
  const niveaux = (["indisponible", "a_eviter"] as const).filter((n) =>
    plages.some((p) => p.niveau === n && estVisible(p)),
  );
  if (niveaux.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground print:hidden">
      {niveaux.map((niveau) => (
        <li key={niveau} className="flex items-center gap-2">
          <span
            aria-hidden
            className={`h-3.5 w-3.5 rounded-sm border border-border ${
              niveau === "indisponible" ? "bande-indisponible" : "bg-eviter/45"
            }`}
          />
          {LIBELLE_PLAGE[niveau]} dans votre semaine
        </li>
      ))}
    </ul>
  );
}
