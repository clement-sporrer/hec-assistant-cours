import type { ReactNode } from "react";

const AUCUN = "0";

// Un constat de la vue d'ensemble : le chiffre, la phrase qui le dit, ce qu'il coûte ou ce qu'il retarde, et
// l'hypothèse quand un montant en dépend. Une ligne entre deux filets, pas une carte.
export function Constat({
  chiffre,
  phrase,
  consequence,
  hypothese,
  estAlerte = false,
  children,
}: {
  chiffre: string;
  phrase: string;
  consequence: ReactNode;
  // Affichée dès qu'un montant repose sur une supposition : jamais un montant sans elle.
  hypothese?: string;
  // Ce qui bloque des étudiants s'écrit en rouge, sauf quand il n'y en a aucun ; le reste en marine.
  estAlerte?: boolean;
  children?: ReactNode;
}) {
  return (
    <li className="grid gap-x-8 gap-y-2 border-t border-border py-7 sm:grid-cols-[9.5rem_minmax(0,1fr)]">
      <p
        className={`titre chiffres text-5xl leading-none sm:text-6xl ${estAlerte && chiffre !== AUCUN ? "text-destructive" : "text-primary"}`}
      >
        {chiffre}
      </p>
      <div className="space-y-2">
        <h3 className="text-xl font-semibold leading-snug text-foreground">{phrase}</h3>
        <p className="mesure text-muted-foreground">{consequence}</p>
        {hypothese && (
          <p className="mesure text-xs text-warning-foreground">
            <span className="rounded bg-warning-soft px-1.5 py-0.5 font-semibold">Hypothèse</span>{" "}
            {hypothese}
          </p>
        )}
        {children}
      </div>
    </li>
  );
}

// Une liste courte « où agir d'abord » : un titre, des lignes, chacune avec son compte à droite.
export function ListeAgir({
  titre,
  vide,
  children,
}: {
  titre: string;
  vide: string;
  children: ReactNode[];
}) {
  return (
    <section>
      <h3 className="font-semibold text-primary">{titre}</h3>
      {children.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">{vide}</p>
      ) : (
        <ul className="mt-2 divide-y divide-border">{children}</ul>
      )}
    </section>
  );
}
