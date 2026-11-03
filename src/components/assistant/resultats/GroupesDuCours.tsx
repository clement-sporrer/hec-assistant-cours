import type { GroupeDuCours } from "@/domain/recommandation";
import { ECOLE } from "@/data/ecole";
import { jourLabel } from "@/data/libelles";

const seancesEnTexte = (g: GroupeDuCours) =>
  g.seances.map((s) => `${jourLabel(s.jour_iso)} ${s.debut} à ${s.fin}`).join(", ");

function places(g: GroupeDuCours): string | null {
  if (!g.places) return null;
  if (g.places.restantes > 0) return `${g.places.restantes} places sur ${g.places.capacite}`;
  return g.places.est_liste_attente ? "Liste d'attente" : "Complet";
}

function Etat({ groupe }: { groupe: GroupeDuCours }) {
  if (groupe.etat === "choisi")
    return <span className="text-sm font-semibold text-accent-strong">Dans votre horaire</span>;
  if (groupe.etat === "chevauche")
    return (
      <span className="text-sm text-muted-foreground">
        Chevauche <span className="chiffres">{groupe.conflits.join(", ")}</span>
      </span>
    );
  return <span className="text-sm text-muted-foreground">Sur une de vos indisponibilités</span>;
}

// Les groupes du cours cette session : celui de l'horaire, ceux qui y entrent tels quels, et pourquoi
// les autres n'y entrent pas. Changer de groupe repasse par le moteur.
export function GroupesDuCours({
  groupes,
  estOccupe,
  onChoisir,
}: {
  groupes: GroupeDuCours[];
  estOccupe: boolean;
  onChoisir: (groupeId: string) => void;
}) {
  if (groupes.length <= 1) return null;
  return (
    <section aria-labelledby="groupes-du-cours" className="space-y-2">
      <h3 id="groupes-du-cours" className="text-sm font-semibold text-foreground">
        Groupes cette session
      </h3>
      <ul className="divide-y divide-border rounded-lg border border-border">
        {groupes.map((g) => (
          <li
            key={g.id}
            className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2.5 ${g.etat === "choisi" ? "bg-accent-soft" : ""}`}
          >
            <div className="min-w-0 space-y-0.5 text-sm">
              <p className="chiffres font-semibold text-foreground">{seancesEnTexte(g)}</p>
              <p className="text-muted-foreground">
                {[g.numero && `Groupe ${g.numero}`, g.lieu, places(g)].filter(Boolean).join(" · ")}
              </p>
              {g.remarques.map((r) => (
                <p key={r} className="text-xs text-warning-foreground">
                  {r}
                </p>
              ))}
            </div>
            {g.etat === "possible" ? (
              <button
                type="button"
                className="btn-secondary px-3! py-1.5! text-sm"
                disabled={estOccupe}
                onClick={() => onChoisir(g.id)}
              >
                Prendre ce groupe
              </button>
            ) : (
              <Etat groupe={g} />
            )}
          </li>
        ))}
      </ul>
      {groupes.some((g) => g.places) && (
        <p className="text-xs text-muted-foreground">
          Places relevées dans {ECOLE.portail} le {ECOLE.date_releve}.
        </p>
      )}
    </section>
  );
}
