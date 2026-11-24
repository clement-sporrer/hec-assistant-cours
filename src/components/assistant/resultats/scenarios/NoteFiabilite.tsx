import { AlertTriangle } from "lucide-react";
import type { SessionResolue } from "@/domain/etudiant/recommandation";
import { ECOLE } from "@/data/marque/ecole";

// Ce qui reste à confirmer avant de s'inscrire, toujours visible : les hypothèses du moteur ne se cachent pas.
export function NoteFiabilite({
  session,
  avertissements,
}: {
  session: SessionResolue;
  avertissements: string[];
}) {
  const principal = session.est_horaire_simule
    ? `Horaire estimé : les horaires de cette session ne sont pas publiés, ceux de ${session.session_source.libelle} sont repris. Confirmez dans ${ECOLE.portail} avant de vous inscrire.`
    : `Confirmez les groupes dans ${ECOLE.portail} avant de vous inscrire.`;
  return (
    <section
      aria-label="À vérifier avant de vous inscrire"
      className="space-y-2 rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning-foreground"
    >
      <p className="flex items-start gap-2 font-semibold">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        {principal}
      </p>
      {avertissements.length > 0 && (
        <ul className="list-disc space-y-1 pl-10">
          {avertissements.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
