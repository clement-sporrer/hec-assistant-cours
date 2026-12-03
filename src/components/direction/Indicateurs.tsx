import type { Compte } from "@/domain/direction/statistiques";
import { largeurJauge, part } from "@/lib/affichage/proportions";

// Chiffres clés et classements, partagés par le tableau de bord et le rapport de session.
// À plat : un bandeau de chiffres et des listes séparées par des filets, sans cartes.

export function BandeauIndicateurs({ children }: { children: React.ReactNode }) {
  return (
    <dl className="flex flex-wrap items-end gap-x-10 gap-y-5 border-y border-border py-5">
      {children}
    </dl>
  );
}

// Le chiffre principal (le premier) domine ; les autres le complètent.
export function Indicateur({
  libelle,
  valeur,
  detail,
  estPrincipal = false,
}: {
  libelle: string;
  valeur: string;
  detail?: string;
  estPrincipal?: boolean;
}) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-sm text-muted-foreground">
        {libelle}
        {detail && <span className="block text-xs">{detail}</span>}
      </dt>
      <dd
        className={`titre chiffres leading-none text-primary ${estPrincipal ? "text-5xl" : "text-2xl"}`}
      >
        {valeur}
      </dd>
    </div>
  );
}

// neutre : ce que les étudiants demandent ; alerte : ce qui les bloque (ambre, pas turquoise).
type TonClassement = "neutre" | "alerte";
const BARRE: Record<TonClassement, string> = {
  neutre: "bg-accent",
  alerte: "bg-ambre",
};

export function Classement({
  titre,
  aide,
  comptes,
  total,
  ton = "neutre",
}: {
  titre: string;
  aide?: string;
  comptes: Compte[];
  total: number;
  ton?: TonClassement;
}) {
  const max = Math.max(1, ...comptes.map((c) => c.nombre));
  return (
    <section className="border-t border-border pt-5">
      <h3 className="font-semibold text-primary">{titre}</h3>
      {aide && <p className="mt-1 text-sm text-muted-foreground">{aide}</p>}
      {comptes.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Rien sur la période.</p>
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
              <div className="mt-1 h-1 rounded-full bg-muted">
                <div
                  className={`h-1 rounded-full ${BARRE[ton]}`}
                  style={{ width: largeurJauge(c.nombre, max) }}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
