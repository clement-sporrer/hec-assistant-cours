import type { CreditsBilan } from "@/domain/etudiant/bilan";
import type { BlocProgression } from "@/domain/etudiant/recommandation";
import { lignesBilan, type LigneBilan } from "@/lib/affichage/bilan-affichage";
import { nomActivite } from "@/lib/texte/phrase-etat";
import { largeurJauge } from "@/lib/affichage/proportions";

function Ligne({ titre, ligne }: { titre: string; ligne: LigneBilan }) {
  const reste = Math.max(0, ligne.requis - ligne.faits);
  return (
    <li className="space-y-2 py-4 first:pt-0 last:pb-0">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-semibold text-foreground">{titre}</span>
        <span className="chiffres text-lg font-bold text-primary">
          {ligne.faits}{" "}
          <span className="text-sm font-normal text-muted-foreground">
            / {ligne.requis} crédits
          </span>
        </span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={`${ligne.faits} crédits faits sur ${ligne.requis}`}
      >
        <div
          className="h-full bg-accent"
          style={{ width: largeurJauge(ligne.faits, ligne.requis) }}
        />
      </div>
      <p className="text-sm text-muted-foreground">
        {reste === 0 ? "Fait" : `Reste ${reste} crédits`}
      </p>
    </li>
  );
}

// Où en est l'étudiant, d'un coup d'œil : obligatoires, options, puis l'activité de fin de programme.
export function BilanCredits({
  blocs,
  credits,
  parcours,
}: {
  blocs: BlocProgression[];
  credits: CreditsBilan | null;
  parcours: string | null;
}) {
  const { obligatoires, options } = lignesBilan(blocs);
  const activite = credits && credits.reserves > 0 ? credits.reserves : null;
  if (!obligatoires && !options && activite === null) return null;
  return (
    <section aria-labelledby="bilan-credits" className="surface p-5 sm:p-6">
      <h2 id="bilan-credits" className="sr-only">
        Vos crédits
      </h2>
      <ul className="divide-y divide-border">
        {obligatoires && <Ligne titre="Cours obligatoires" ligne={obligatoires} />}
        {options && <Ligne titre="Cours à option" ligne={options} />}
        {activite !== null && (
          <li className="flex items-baseline justify-between gap-3 py-4 first:pt-0 last:pb-0">
            <span className="font-semibold text-foreground">{nomActivite(parcours)}</span>
            <span className="text-sm text-muted-foreground">
              <span className="chiffres">{activite}</span> crédits · à faire
            </span>
          </li>
        )}
      </ul>
    </section>
  );
}
