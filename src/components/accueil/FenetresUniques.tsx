import { CalendarClock } from "lucide-react";
import type { CoursRare } from "@/domain/etudiant/bilan";
import { SAISON_DANS_LA_PHRASE } from "@/data/libelles";

// Les obligatoires offerts une seule saison par an : les rater repousse d'un an. Dit en tête du bilan,
// avant toute préparation de session. Les options rares restent dans les résultats, où elles se choisissent.
export function FenetresUniques({ rares }: { rares: CoursRare[] }) {
  const obligatoires = rares.filter((c) => c.est_obligatoire);
  if (obligatoires.length === 0) return null;
  return (
    <section
      aria-label="Cours obligatoires offerts une seule saison"
      className="space-y-2 rounded-lg bg-warning-soft p-4 text-foreground"
    >
      <h2 className="flex items-center gap-2 font-semibold">
        <CalendarClock className="h-4 w-4 shrink-0" aria-hidden />
        {obligatoires.length === 1
          ? "Un cours obligatoire n'est offert qu'une saison par an"
          : `${obligatoires.length} cours obligatoires ne sont offerts qu'une saison par an`}
      </h2>
      <ul className="space-y-1 text-sm">
        {obligatoires.map((c) => (
          <li key={c.code}>
            <span className="chiffres font-semibold">{c.code}</span> {c.titre} : seulement{" "}
            {SAISON_DANS_LA_PHRASE[c.saison]}.
          </li>
        ))}
      </ul>
      <p className="text-sm">Le reporter, c'est attendre un an.</p>
    </section>
  );
}
