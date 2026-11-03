import type { CreditsBilan } from "@/domain/bilan";

// Où en est l'étudiant face au total du programme : faits, gardés pour le mémoire ou le stage, restants.
export function CarteCredits({ credits }: { credits: CreditsBilan | null }) {
  if (!credits)
    return (
      <section className="surface p-5 text-sm text-muted-foreground">
        Ce programme ne publie pas son total de crédits.
      </section>
    );
  const part = (n: number) => `${credits.total === 0 ? 0 : (n / credits.total) * 100}%`;
  return (
    <section className="surface space-y-3 p-5" aria-labelledby="credits-programme">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="credits-programme" className="font-semibold text-primary">
          Crédits du programme
        </h2>
        <p className="chiffres text-2xl font-bold text-primary">
          {credits.faits}{" "}
          <span className="text-base font-medium text-muted-foreground">/ {credits.total}</span>
        </p>
      </div>
      <div className="flex h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className="bg-primary" style={{ width: part(credits.faits) }} />
        <div className="bg-accent" style={{ width: part(credits.reserves) }} />
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
        <li>{credits.faits} crédits faits</li>
        {credits.reserves > 0 && (
          <li>{credits.reserves} gardés pour le mémoire, le projet ou le stage</li>
        )}
        <li>
          {credits.restants === 0
            ? "Aucun cours de plus ne compterait"
            : `${credits.restants} crédits de cours à faire`}
        </li>
      </ul>
    </section>
  );
}
