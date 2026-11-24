import { useState } from "react";
import { Plus, X } from "lucide-react";
import type { CoursReferentiel } from "@/domain/etudiant/recommandation";
import {
  ALTERNATIVES_MAX,
  CONDITIONS_REGLE,
  TYPES_REGLE,
  regleSaisieSchema,
  type RegleSaisie,
} from "@/domain/direction/regles";
import { LIBELLE_CONDITION_REGLE, LIBELLE_TYPE_REGLE } from "@/data/libelles";

type Saisie = Omit<RegleSaisie, "programme">;

const SAISIE_VIDE: Saisie = {
  type: "prealable",
  cours: "",
  requis: "",
  alternatives: [],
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

// « ou l'un de ces cours » : chaque cours ajouté satisfait la règle à la place du requis.
function ChoixAlternatives({
  cours,
  exclus,
  valeur,
  onChange,
}: {
  cours: CoursReferentiel[];
  exclus: string[];
  valeur: string[];
  onChange: (codes: string[]) => void;
}) {
  const proposables = cours.filter((c) => !exclus.includes(c.code) && !valeur.includes(c.code));
  return (
    <div className="text-sm md:col-span-2">
      <label>
        ou l'un de ces cours (facultatif)
        <select
          className="field mt-1"
          value=""
          disabled={valeur.length >= ALTERNATIVES_MAX}
          onChange={(e) => e.target.value && onChange([...valeur, e.target.value])}
        >
          <option value="">
            {valeur.length >= ALTERNATIVES_MAX
              ? `${ALTERNATIVES_MAX} cours au plus`
              : "Ajouter un cours qui remplace le requis"}
          </option>
          {proposables.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} {c.titre}
            </option>
          ))}
        </select>
      </label>
      {valeur.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {valeur.map((code) => (
            <button
              key={code}
              type="button"
              aria-label={`Retirer ${code}`}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 chiffres hover:bg-muted"
              onClick={() => onChange(valeur.filter((c) => c !== code))}
            >
              {code} <X className="h-3 w-3 text-muted-foreground" aria-hidden />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function FormulaireRegle({
  programme,
  cours,
  estOccupe,
  onAjouter,
}: {
  // Portée de la règle saisie : le programme choisi en haut de la section.
  programme: string;
  cours: CoursReferentiel[];
  estOccupe: boolean;
  onAjouter: (regle: RegleSaisie) => Promise<boolean>;
}) {
  const [saisie, setSaisie] = useState<Saisie>(SAISIE_VIDE);
  const [erreur, setErreur] = useState<string | null>(null);
  const set = (s: Partial<Saisie>) => setSaisie({ ...saisie, ...s });

  async function soumettre() {
    const valide = regleSaisieSchema.safeParse({ ...saisie, programme });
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
        onChange={(c) =>
          set({ requis: c, alternatives: saisie.alternatives.filter((a) => a !== c) })
        }
      />
      <ChoixAlternatives
        cours={cours}
        exclus={[saisie.cours, saisie.requis]}
        valeur={saisie.alternatives}
        onChange={(alternatives) => set({ alternatives })}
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
