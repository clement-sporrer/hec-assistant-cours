import type { Blocage } from "@/domain/etudiant/recommandation";

interface Props {
  blocages: Blocage[];
}

const SANS_CAUSE_UNIQUE =
  "Aucune de vos réponses ne bloque à elle seule : c'est leur combinaison. Il faut en assouplir au moins deux.";

function Bloc({ titre, blocages }: { titre: string; blocages: Blocage[] }) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-primary">{titre}</h3>
      <ul className="space-y-3">
        {blocages.map((b) => (
          <li key={b.cause} className="text-sm">
            <p className="text-foreground">{b.cause}</p>
            {b.details.length > 0 && (
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted-foreground">
                {b.details.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

// Ce qui bloque (lever cette seule contrainte suffit), puis ce qui réduit aussi le choix.
export function ListeBlocages({ blocages }: Props) {
  const decisifs = blocages.filter((b) => b.est_decisif);
  const autres = blocages.filter((b) => !b.est_decisif);
  return (
    <div className="space-y-5">
      {decisifs.length > 0 ? (
        <Bloc titre="Ce qui bloque" blocages={decisifs} />
      ) : (
        <p className="text-sm text-foreground">{SANS_CAUSE_UNIQUE}</p>
      )}
      {autres.length > 0 && (
        <Bloc
          titre={decisifs.length > 0 ? "Ce qui réduit aussi le choix" : "Ce qui réduit le choix"}
          blocages={autres}
        />
      )}
    </div>
  );
}
