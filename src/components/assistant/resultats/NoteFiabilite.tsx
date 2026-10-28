import { Info } from "lucide-react";
import type { SessionResolue } from "@/domain/recommandation";

// Une seule ligne discrète : ce qui reste à confirmer avant de s'inscrire.
export function NoteFiabilite({
  session,
  avertissements,
}: {
  session: SessionResolue;
  avertissements: string[];
}) {
  const principal = session.est_horaire_simule
    ? `Horaire estimé d'après la session ${session.session_source.libelle}. Confirmez dans HEC en ligne avant de vous inscrire.`
    : "Confirmez les groupes dans HEC en ligne avant de vous inscrire.";
  return (
    <details className="group text-sm text-muted-foreground">
      <summary className="flex cursor-pointer list-none items-start gap-2">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>
          {principal} <span className="text-accent-strong group-open:hidden">En savoir plus</span>
        </span>
      </summary>
      <ul className="mt-2 list-disc space-y-1 pl-12">
        {avertissements.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>
    </details>
  );
}
