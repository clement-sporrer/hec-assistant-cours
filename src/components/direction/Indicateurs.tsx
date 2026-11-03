import type { Compte } from "@/domain/statistiques";
import { part } from "@/lib/proportions";

// Chiffre clé et classement en barres, partagés par le tableau de bord et le rapport de session.

export function Indicateur({
  libelle,
  valeur,
  detail,
}: {
  libelle: string;
  valeur: string;
  detail?: string;
}) {
  return (
    <div className="surface p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {libelle}
      </p>
      <p className="chiffres mt-1 text-2xl font-bold text-primary">{valeur}</p>
      {detail && <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>}
    </div>
  );
}

export function Classement({
  titre,
  aide,
  comptes,
  total,
}: {
  titre: string;
  aide?: string;
  comptes: Compte[];
  total: number;
}) {
  const max = Math.max(1, ...comptes.map((c) => c.nombre));
  return (
    <section className="surface p-5">
      <h3 className="font-semibold text-primary">{titre}</h3>
      {aide && <p className="mt-1 text-xs text-muted-foreground">{aide}</p>}
      {comptes.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">Rien sur la période.</p>
      ) : (
        <ol className="mt-4 space-y-2.5 text-sm">
          {comptes.map((c) => (
            <li key={c.libelle}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-foreground">{c.libelle}</span>
                <span className="chiffres shrink-0 text-muted-foreground">
                  {c.nombre} · {part(c.nombre, total)} %
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-muted">
                <div
                  className="h-1.5 rounded-full bg-accent"
                  style={{ width: `${(c.nombre / max) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
