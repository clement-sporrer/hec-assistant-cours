import { useState } from "react";
import { Plus } from "lucide-react";
import type { CoursReferentiel } from "@/domain/recommandation";
import {
  CONDITIONS_REGLE,
  TYPES_REGLE,
  regleSaisieSchema,
  type RegleSaisie,
} from "@/domain/regles";
import { LIBELLE_CONDITION_REGLE, LIBELLE_TYPE_REGLE } from "@/data/libelles";

const SAISIE_VIDE: RegleSaisie = {
  type: "prealable",
  cours: "",
  requis: "",
  condition: "toujours",
  note: null,
};

function ChoixCours({
  label,
  cours,
  valeur,
  onChange,
}: {
  label: string;
  cours: CoursReferentiel[];
  valeur: string;
  onChange: (code: string) => void;
}) {
  return (
    <label className="text-sm">
      {label}
      <select className="field mt-1" value={valeur} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choisir un cours</option>
        {cours.map((c) => (
          <option key={c.code} value={c.code}>
            {c.code} {c.titre}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FormulaireRegle({
  cours,
  estOccupe,
  onAjouter,
}: {
  cours: CoursReferentiel[];
  estOccupe: boolean;
  onAjouter: (regle: RegleSaisie) => Promise<boolean>;
}) {
  const [saisie, setSaisie] = useState<RegleSaisie>(SAISIE_VIDE);
  const [erreur, setErreur] = useState<string | null>(null);
  const set = (s: Partial<RegleSaisie>) => setSaisie({ ...saisie, ...s });

  async function soumettre() {
    const valide = regleSaisieSchema.safeParse(saisie);
    if (!valide.success) return setErreur(valide.error.issues[0]?.message ?? "Règle incomplète.");
    setErreur(null);
    if (await onAjouter(valide.data)) setSaisie(SAISIE_VIDE);
  }

  return (
    <form
      className="surface grid gap-4 p-5 md:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        void soumettre();
      }}
    >
      <h2 className="font-semibold text-primary md:col-span-2">Ajouter une règle</h2>
      <ChoixCours
        label="Le cours"
        cours={cours}
        valeur={saisie.cours}
        onChange={(c) => set({ cours: c })}
      />
      <ChoixCours
        label="exige le cours"
        cours={cours}
        valeur={saisie.requis}
        onChange={(c) => set({ requis: c })}
      />
      <label className="text-sm">
        Type
        <select
          className="field mt-1"
          value={saisie.type}
          onChange={(e) => set({ type: e.target.value as RegleSaisie["type"] })}
        >
          {TYPES_REGLE.map((t) => (
            <option key={t} value={t}>
              {LIBELLE_TYPE_REGLE[t]}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        S'applique à
        <select
          className="field mt-1"
          value={saisie.condition}
          onChange={(e) => set({ condition: e.target.value as RegleSaisie["condition"] })}
        >
          {CONDITIONS_REGLE.map((c) => (
            <option key={c} value={c}>
              {LIBELLE_CONDITION_REGLE[c]}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm md:col-span-2">
        Note affichée à l'étudiant (facultatif)
        <input
          className="field mt-1"
          maxLength={300}
          value={saisie.note ?? ""}
          onChange={(e) => set({ note: e.target.value || null })}
        />
      </label>
      {erreur && (
        <p role="alert" className="text-sm text-destructive md:col-span-2">
          {erreur}
        </p>
      )}
      <div className="md:col-span-2">
        <button type="submit" className="btn-primary" disabled={estOccupe}>
          <Plus className="h-4 w-4" /> Ajouter la règle
        </button>
      </div>
    </form>
  );
}
