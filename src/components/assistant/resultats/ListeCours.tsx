import { Clock } from "lucide-react";
import type { CoursPropose } from "@/domain/recommandation";
import {
  estCategorieObligatoire,
  jourLabel,
  LIBELLE_CATEGORIE_COURT,
  LIBELLE_LANGUE,
} from "@/data/libelles";
import { teinteCours } from "@/lib/scenario-affichage";

function Badge({ categorie }: { categorie: string }) {
  const estObligatoire = estCategorieObligatoire(categorie);
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
        estObligatoire ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
      }`}
    >
      {LIBELLE_CATEGORIE_COURT[categorie] ?? categorie}
    </span>
  );
}

// La liste dit ce que le calendrier ne montre pas : titre complet, groupe, langue, raisons.
export function ListeCours({ cours }: { cours: CoursPropose[] }) {
  return (
    <ul className="divide-y divide-border">
      {cours.map((c, index) => (
        <li key={c.id} className="flex gap-3 py-4 first:pt-0 last:pb-0">
          <span
            aria-hidden
            className="pastille-cours mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ ["--teinte" as string]: teinteCours(index) }}
          />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="chiffres font-semibold text-primary">{c.code}</span>
              <span className="font-medium text-foreground">{c.titre}</span>
              <Badge categorie={c.categorie} />
            </div>
            <p className="chiffres text-sm text-muted-foreground">
              {c.seances.map((s) => `${jourLabel(s.jour_iso)} ${s.debut} à ${s.fin}`).join(", ")}
              {c.groupe && ` · groupe ${c.groupe}`}
              {c.langue && ` · ${LIBELLE_LANGUE[c.langue]}`}
            </p>
            {c.raisons.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {c.raisons.map((r) => (
                  <li
                    key={r}
                    className="rounded-md bg-accent-soft px-2 py-0.5 text-xs text-accent-strong"
                  >
                    {r}
                  </li>
                ))}
              </ul>
            )}
            {c.remarques.map((r) => (
              <p key={r} className="flex items-center gap-1.5 text-xs text-warning-foreground">
                <Clock className="h-3.5 w-3.5" aria-hidden /> {r}
              </p>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
