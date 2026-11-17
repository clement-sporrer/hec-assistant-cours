import { Plus } from "lucide-react";
import type { CoursEchangeable } from "@/domain/recommandation";
import { jourLabel, libelleCategorie } from "@/data/libelles";

// Combien d'autres cours se lisent d'un coup ; le reste s'ouvre au clic.
const VISIBLES = 5;

function Ligne({
  cours,
  estBloque,
  onPrendre,
}: {
  cours: CoursEchangeable;
  estBloque: boolean;
  onPrendre: (id: string) => void;
}) {
  return (
    <li className="flex items-center gap-3 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-snug">
          <span className="chiffres text-primary">{cours.code}</span>{" "}
          <span className="text-foreground">{cours.titre}</span>
        </p>
        <p className="chiffres mt-0.5 text-sm text-muted-foreground">
          {cours.seances.map((s) => `${jourLabel(s.jour_iso)} ${s.debut} à ${s.fin}`).join(", ")} ·{" "}
          {libelleCategorie(cours.categorie)}
          {cours.alerte_report && " · offert une seule saison"}
        </p>
      </div>
      <button
        type="button"
        className="btn-secondary shrink-0"
        disabled={estBloque}
        title={estBloque ? "Retirez d'abord un cours gardé" : undefined}
        aria-label={`Prendre ${cours.code}`}
        onClick={() => onPrendre(cours.id)}
      >
        <Plus className="h-4 w-4" aria-hidden /> Prendre
      </button>
    </li>
  );
}

// Les autres cours qui entrent dans la semaine de l'étudiant, les mieux classés d'abord. En prendre un le garde
// et relance le calcul : on choisit ce qu'on veut, au lieu d'écarter un par un ce qu'on ne veut pas.
export function AutresCours({
  cours,
  peutPrendre,
  estOccupe,
  onPrendre,
}: {
  cours: CoursEchangeable[];
  // Faux quand tous les cours demandés sont déjà gardés : il n'y a plus de place à donner.
  peutPrendre: boolean;
  estOccupe: boolean;
  onPrendre: (id: string) => void;
}) {
  if (cours.length === 0) return null;
  const estBloque = estOccupe || !peutPrendre;
  const visibles = cours.slice(0, VISIBLES);
  const suite = cours.slice(VISIBLES);
  return (
    <section
      className="space-y-1 border-t border-border pt-6 print:hidden"
      aria-labelledby="autres-cours"
    >
      <h3 id="autres-cours" className="titre text-xl text-primary">
        Un autre cours vous tente ?
      </h3>
      <p className="mesure text-sm text-muted-foreground">
        Ceux-ci entrent aussi dans votre semaine. Prenez-en un : vos horaires se refont avec lui.
        {!peutPrendre && " Tous vos cours sont déjà gardés : retirez-en un en haut de l'écran."}
      </p>
      <ul className="divide-y divide-border">
        {visibles.map((c) => (
          <Ligne key={c.id} cours={c} estBloque={estBloque} onPrendre={onPrendre} />
        ))}
      </ul>
      {suite.length > 0 && (
        <details className="group">
          <summary className="-my-1 inline-flex min-h-11 cursor-pointer list-none items-center text-sm font-semibold text-accent-strong underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Voir {suite.length} autres cours</span>
            <span className="hidden group-open:inline">Réduire</span>
          </summary>
          <ul className="divide-y divide-border border-t border-border">
            {suite.map((c) => (
              <Ligne key={c.id} cours={c} estBloque={estBloque} onPrendre={onPrendre} />
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
