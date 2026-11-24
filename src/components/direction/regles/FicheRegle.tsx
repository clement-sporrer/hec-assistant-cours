import { BoutonConfirme } from "@/components/direction/BoutonConfirme";
import { CodeCours, CoursExiges } from "@/components/direction/regles/CodesRegle";
import type { Regle } from "@/domain/direction/regles";
import { LIBELLE_CONDITION_REGLE, LIBELLE_TYPE_REGLE } from "@/data/libelles";

interface Props {
  regle: Regle;
  titres: Map<string, string>;
  estOccupe: boolean;
  onBasculer: (id: string) => void;
  onSupprimer: (id: string) => void;
}

// Une règle en fiche, pour les écrans étroits où le tableau ne tient pas.
export function FicheRegle({ regle: r, titres, estOccupe, onBasculer, onSupprimer }: Props) {
  return (
    <li className={`space-y-2 py-4 text-sm ${r.est_active ? "" : "opacity-50"}`}>
      <p>
        <CodeCours code={r.cours} titres={titres} />
      </p>
      <div className="text-muted-foreground">
        {LIBELLE_TYPE_REGLE[r.type]} · {LIBELLE_CONDITION_REGLE[r.condition]}
      </div>
      <div>
        <CoursExiges regle={r} titres={titres} />
      </div>
      {r.note && <p className="text-muted-foreground">{r.note}</p>}
      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={r.est_active}
            disabled={estOccupe}
            onChange={() => onBasculer(r.id)}
          />
          Active
        </label>
        <BoutonConfirme
          libelle={`Supprimer la règle ${r.cours} exige ${r.requis}`}
          confirmation="Supprimer"
          estOccupe={estOccupe}
          onConfirmer={() => onSupprimer(r.id)}
        />
      </div>
    </li>
  );
}
