import { LANGUES, type Langue } from "@/domain/catalogue";
import {
  COURS_EXCLUS_MAX,
  PRIORITES,
  TEXTE_INTERET_MAX,
  type Preferences,
} from "@/domain/preferences";
import type { FamilleReferentiel } from "@/domain/recommandation";
import { LIBELLE_LANGUE, LIBELLE_PRIORITE } from "@/data/libelles";
import type { CoursAffiche } from "@/lib/cours-du-programme";
import { Champ } from "@/components/assistant/etapes/Champ";
import { ChoixCours } from "@/components/assistant/champs/ChoixCours";
import { Segmente } from "@/components/assistant/champs/Segmente";

const OPTIONS_PRIORITE = PRIORITES.map((p) => ({ valeur: p, libelle: LIBELLE_PRIORITE[p] }));

const basculer = <T,>(liste: T[], valeur: T) =>
  liste.includes(valeur) ? liste.filter((x) => x !== valeur) : [...liste, valeur];

export function EtapeEnvies({
  famillesDisponibles,
  coursProposables,
  preferences,
  setPreferences,
}: {
  famillesDisponibles: FamilleReferentiel[];
  coursProposables: CoursAffiche[];
  preferences: Preferences;
  setPreferences: (p: Partial<Preferences>) => void;
}) {
  const { interets, langues, cours_imposes, cours_exclus } = preferences;
  const familles = interets.familles ?? [];

  return (
    <div className="space-y-9">
      <Champ
        titre="Cours à garder"
        aide="Facultatif. Ils seront dans chaque horaire ; si c'est impossible, on vous dit pourquoi."
      >
        <ChoixCours
          libelle="Garder un cours"
          coursProposables={coursProposables.filter((c) => !cours_exclus.includes(c.id))}
          choisis={cours_imposes}
          maximum={preferences.nombre_cours.valeur}
          onChange={(ids) => setPreferences({ cours_imposes: ids })}
        />
      </Champ>

      <Champ
        titre="Cours à écarter"
        aide="Facultatif. Ils ne vous seront jamais proposés, ni dans une langue ni dans l'autre."
      >
        <ChoixCours
          libelle="Écarter un cours"
          coursProposables={coursProposables.filter((c) => !cours_imposes.includes(c.id))}
          choisis={cours_exclus}
          maximum={COURS_EXCLUS_MAX}
          estExclusion
          onChange={(ids) => setPreferences({ cours_exclus: ids })}
        />
      </Champ>

      {famillesDisponibles.length > 0 && (
        <Champ
          titre="Ce qui vous intéresse"
          aide="Facultatif. Choisissez une ou plusieurs familles : leurs cours passent en premier, aucun n'est écarté."
        >
          <div className="flex flex-wrap gap-2">
            {famillesDisponibles.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={familles.includes(f.id)}
                onClick={() =>
                  setPreferences({
                    interets: { ...interets, familles: basculer(familles, f.id) },
                  })
                }
                className="tuile flex-row! px-3! py-1.5! text-sm"
              >
                <span className="text-primary">{f.libelle}</span>
              </button>
            ))}
          </div>
        </Champ>
      )}

      <Champ
        titre="Un sujet précis"
        aide="Facultatif. Écrivez-le comme il vous vient : les cours dont la description s'en rapproche passent aussi en premier."
      >
        <input
          type="text"
          className="field max-w-xl"
          maxLength={TEXTE_INTERET_MAX}
          aria-label="Sujet qui vous intéresse"
          placeholder="Par exemple : apprentissage automatique en finance, gouvernance des données"
          value={interets.texte ?? ""}
          onChange={(e) => setPreferences({ interets: { ...interets, texte: e.target.value } })}
        />
      </Champ>

      <Champ
        titre="Si tout ne rentre pas, privilégier"
        aide="Départage les cours quand l'horaire ne permet pas de tout prendre."
      >
        <Segmente
          label="Priorité"
          options={OPTIONS_PRIORITE}
          valeur={preferences.priorite}
          onChange={(priorite) => setPreferences({ priorite })}
        />
      </Champ>

      <Champ
        titre="Langues d'enseignement"
        aide="Un cours dans une langue non cochée ne vous sera jamais proposé."
      >
        <div className="flex flex-wrap gap-3">
          {LANGUES.map((langue: Langue) => {
            const estSeule = langues.length === 1 && langues.includes(langue);
            return (
              <button
                key={langue}
                type="button"
                role="checkbox"
                aria-checked={langues.includes(langue)}
                // Au moins une langue reste cochée : sans elle, aucun cours ne serait possible.
                aria-disabled={estSeule}
                onClick={() => !estSeule && setPreferences({ langues: basculer(langues, langue) })}
                className="tuile min-w-36 flex-row! items-center! justify-center! py-3! aria-disabled:cursor-not-allowed"
              >
                <span className="font-semibold text-primary">{LIBELLE_LANGUE[langue]}</span>
              </button>
            );
          })}
        </div>
      </Champ>
    </div>
  );
}
