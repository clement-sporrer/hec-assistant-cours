import { AlertTriangle } from "lucide-react";
import { SOURCES_A_RELIRE, type ParcoursOfficiel } from "@/domain/programmes";
import { libelleCategorie } from "@/data/libelles";
import { LIBELLE_SOURCE_NATURE } from "@/data/direction/direction";

// Blocs tels que l'outil les a compris : la direction relit ceux dont la nature est déduite.
export function StructureProgramme({ parcours }: { parcours: ParcoursOfficiel[] }) {
  if (parcours.length === 0) return null;
  const aRelire = parcours
    .flatMap((p) => p.blocs)
    .filter((b) => SOURCES_A_RELIRE.includes(b.nature_source));
  return (
    <section className="surface space-y-4 p-5" aria-labelledby="structure-programme">
      <div>
        <h2 id="structure-programme" className="font-semibold text-primary">
          Structure du programme
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {aRelire.length === 0
            ? "La nature de chaque bloc vient de son titre publié ou d'une correction."
            : `${aRelire.length} exigences ont été classées par Credo (obligatoire ou à option) sans être écrites telles quelles sur la page du programme : vérifiez-les. Une erreur ? Signalez-la à l'équipe Credo, la correction vaut pour tous vos étudiants.`}
        </p>
      </div>
      {parcours.map((p) => (
        <div key={p.nom ?? "programme"} className="space-y-2">
          {p.nom && <h3 className="text-sm font-semibold">{p.nom}</h3>}
          <ul className="divide-y divide-border text-sm">
            {p.blocs.map((b) => {
              const estARelire = SOURCES_A_RELIRE.includes(b.nature_source);
              return (
                <li key={b.id} className="flex flex-wrap items-baseline justify-between gap-3 py-2">
                  <span>
                    {b.nom} <span className="text-muted-foreground">({b.codes.length} cours)</span>
                  </span>
                  <span
                    className={`flex items-center gap-1 text-xs ${estARelire ? "text-warning-foreground" : "text-muted-foreground"}`}
                  >
                    {estARelire && <AlertTriangle className="h-3.5 w-3.5" aria-hidden />}
                    {libelleCategorie(b.nature)} · {LIBELLE_SOURCE_NATURE[b.nature_source]}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
