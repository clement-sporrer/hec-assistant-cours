import { CheckCircle2, Circle } from "lucide-react";
import type { EtapeParcours } from "@/domain/etudiant/recommandation";

// Recommandation des professeurs du programme : un repère, sans effet sur les scénarios.
export function RecommandationProgramme({ etapes }: { etapes: EtapeParcours[] | null }) {
  if (etapes === null) return null;
  return (
    <section className="surface p-5" aria-labelledby="recommandation">
      <h2 id="recommandation" className="font-semibold text-primary">
        Recommandé par le programme
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        L'ordre suggéré par les professeurs pour votre parcours.
      </p>
      <ol className="mt-4 space-y-4 text-sm">
        {etapes.map((etape) => (
          <li key={etape.ordre}>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {etape.trimestre}
            </p>
            <ul className="mt-1.5 space-y-1.5">
              {etape.cours.map((c) => (
                <li key={c.code} className="flex items-start gap-2">
                  {c.est_fait ? (
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                      aria-label="Fait"
                    />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-input" aria-label="À faire" />
                  )}
                  <span className={c.est_fait ? "text-muted-foreground" : "text-foreground"}>
                    <span className="chiffres font-semibold">{c.code}</span> {c.titre}
                  </span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}
