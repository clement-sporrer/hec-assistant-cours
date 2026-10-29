import { LANGUES, type Langue } from "@/domain/catalogue";
import { PRIORITES, type Preferences } from "@/domain/preferences";
import type { EtiquetteReferentiel } from "@/domain/recommandation";
import { NOTE_ETIQUETTES } from "@/data/etiquettes";
import { LIBELLE_LANGUE, LIBELLE_PRIORITE } from "@/data/libelles";
import type { CoursAffiche } from "@/lib/cours-du-programme";
import { Champ } from "@/components/assistant/etapes/Champ";
import { ChoixCoursImposes } from "@/components/assistant/champs/ChoixCoursImposes";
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
  const { interets, langues } = preferences;
  const nombreInterets = interets.domaines.length + interets.etiquettes.length;

  return (
    <div className="space-y-9">
      <Champ
        titre="Cours à suivre absolument"
        aide="Facultatif. Chaque scénario contiendra ces cours, ou expliquera pourquoi c'est impossible."
      >
        <ChoixCoursImposes
          coursProposables={coursProposables}
          imposes={preferences.cours_imposes}
          maximum={preferences.nombre_cours.valeur}
          onChange={(cours_imposes) => setPreferences({ cours_imposes })}
        />
      </Champ>

      <Champ
        titre="Ce qui vous intéresse"
        aide="Facultatif. Un grand domaine, ou des thèmes plus précis : ces cours passent en premier."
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
              <span className="font-medium text-primary">{d}</span>
            </button>
          ))}
        </div>
        {etiquettesDisponibles.length > 0 && (
          <div className="space-y-2 pt-1">
            <p className="text-sm font-medium text-foreground">Préciser par thème</p>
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
              libelle="Au moins un cours de ces intérêts"
              aide="Chaque scénario en contiendra obligatoirement un."
              valeur={interets.imperatif}
              onChange={(imperatif) => setPreferences({ interets: { ...interets, imperatif } })}
            />
          </div>
        )}
      </Champ>

      <Champ titre="Votre priorité cette session">
        <Segmente
          label="Priorité"
          options={OPTIONS_PRIORITE}
          valeur={preferences.priorite}
          onChange={(priorite) => setPreferences({ priorite })}
        />
      </Champ>

      <Champ
        titre="Langues d'enseignement"
        aide="Un cours dans une langue non cochée ne sera jamais proposé."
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
                <span className="font-medium text-primary">{LIBELLE_LANGUE[langue]}</span>
              </button>
            );
          })}
        </div>
      </Champ>
    </div>
  );
}
