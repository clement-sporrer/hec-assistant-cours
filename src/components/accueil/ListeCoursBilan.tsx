import type { CoursBilan } from "@/domain/bilan";

// Une liste de cours du bilan, avec ce qui la justifie ; vide, elle dit pourquoi c'est une bonne nouvelle.
export function ListeCoursBilan<T extends CoursBilan>({
  titre,
  aide,
  cours,
  vide,
  detail,
  children,
}: {
  titre: string;
  aide: string;
  cours: T[];
  vide: string;
  detail?: (c: T) => string;
  // Complément sous la liste (ex. options repliées).
  children?: React.ReactNode;
}) {
  return (
    <section className="surface space-y-3 p-5">
      <div>
        <h2 className="font-semibold text-primary">{titre}</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{aide}</p>
      </div>
      {cours.length === 0 ? (
        <p className="text-sm text-accent-strong">{vide}</p>
      ) : (
        <ul className="divide-y divide-border text-sm">
          {cours.map((c) => (
            <li key={c.code} className="py-2">
              <span className="chiffres font-semibold">{c.code}</span> {c.titre}
              {detail && <span className="block text-xs text-muted-foreground">{detail(c)}</span>}
            </li>
          ))}
        </ul>
      )}
      {children}
    </section>
  );
}
