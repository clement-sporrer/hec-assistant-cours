import { LANGUES, type Langue } from "@/domain/catalogue";
import {
  COURS_EXCLUS_MAX,
  PRIORITES,
  TEXTE_INTERET_MAX,
  type Preferences,
} from "@/domain/preferences";
import type { EtiquetteReferentiel } from "@/domain/recommandation";
import { EST_ETIQUETTES_PROPOSEES, NOTE_ETIQUETTES } from "@/data/etiquettes";
import { LIBELLE_LANGUE, LIBELLE_PRIORITE } from "@/data/libelles";
import type { CoursAffiche } from "@/lib/cours-du-programme";
import { Champ } from "@/components/assistant/etapes/Champ";
import { ChoixCours } from "@/components/assistant/champs/ChoixCours";
import { Interrupteur } from "@/components/assistant/champs/Interrupteur";
import { Segmente } from "@/components/assistant/champs/Segmente";

const OPTIONS_PRIORITE = PRIORITES.map((p) => ({ valeur: p, libelle: LIBELLE_PRIORITE[p] }));

const basculer = <T,>(liste: T[], valeur: T) =>
  liste.includes(valeur) ? liste.filter((x) => x !== valeur) : [...liste, valeur];

export function EtapeEnvies({
  domainesDisponibles,
  etiquettesDisponibles,
  coursProposables,
  preferences,
  setPreferences,
}: {
  domainesDisponibles: string[];
  etiquettesDisponibles: EtiquetteReferentiel[];
  coursProposables: CoursAffiche[];
  preferences: Preferences;
  setPreferences: (p: Partial<Preferences>) => void;
}) {
  const { interets, langues, cours_imposes, cours_exclus } = preferences;
  const nombreInterets = interets.domaines.length + interets.etiquettes.length;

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

      <Champ
        titre="Un sujet précis"
        aide="Facultatif. Écrivez-le comme il vous vient : les cours dont la description s'en rapproche passent en premier, aucun n'est écarté."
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
        titre="Domaines qui vous intéressent"
        aide="Facultatif. Un grand domaine ou des thèmes précis : les cours qui y correspondent passent en premier."
      >
        <div className="grid gap-3 sm:grid-cols-3">
          {domainesDisponibles.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={interets.domaines.includes(d)}
              onClick={() =>
                setPreferences({
                  interets: { ...interets, domaines: basculer(interets.domaines, d) },
                })
              }
              className="tuile justify-center! py-4!"
            >
              <span className="font-semibold text-primary">{d}</span>
            </button>
          ))}
        </div>
        {EST_ETIQUETTES_PROPOSEES && etiquettesDisponibles.length > 0 && (
          <div className="space-y-2 pt-1">
            <p className="text-sm font-semibold text-foreground">Préciser par thème</p>
            <div className="flex flex-wrap gap-2">
              {etiquettesDisponibles.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  aria-pressed={interets.etiquettes.includes(e.id)}
                  onClick={() =>
                    setPreferences({
                      interets: { ...interets, etiquettes: basculer(interets.etiquettes, e.id) },
                    })
                  }
                  className="tuile flex-row! px-3! py-1.5! text-sm"
                >
                  <span className="text-primary">{e.libelle}</span>
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">{NOTE_ETIQUETTES}</p>
          </div>
        )}
        {nombreInterets > 0 && (
          <div className="max-w-md pt-1">
            <Interrupteur
              libelle="Exiger au moins un cours de ces domaines"
              aide="Sinon, ils passent seulement en premier quand l'horaire le permet."
              valeur={interets.imperatif}
              onChange={(imperatif) => setPreferences({ interets: { ...interets, imperatif } })}
            />
          </div>
        )}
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
