import { LANGUES, type Langue } from "@/domain/catalogue";
import { PRIORITES, type Preferences } from "@/domain/preferences";
import { LIBELLE_LANGUE, LIBELLE_PRIORITE } from "@/data/libelles";
import { Champ } from "@/components/assistant/etapes/Champ";
import { Interrupteur } from "@/components/assistant/champs/Interrupteur";
import { Segmente } from "@/components/assistant/champs/Segmente";

const OPTIONS_PRIORITE = PRIORITES.map((p) => ({ valeur: p, libelle: LIBELLE_PRIORITE[p] }));

const basculer = <T,>(liste: T[], valeur: T) =>
  liste.includes(valeur) ? liste.filter((x) => x !== valeur) : [...liste, valeur];

export function EtapeEnvies({
  domainesDisponibles,
  preferences,
  setPreferences,
}: {
  domainesDisponibles: string[];
  preferences: Preferences;
  setPreferences: (p: Partial<Preferences>) => void;
}) {
  const { interets, langues } = preferences;

  return (
    <div className="space-y-9">
      <Champ
        titre="Ce qui vous intéresse"
        aide="Facultatif. Les cours à option de ces domaines passent en premier."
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
        {interets.domaines.length > 0 && (
          <div className="max-w-md pt-1">
            <Interrupteur
              libelle="Au moins un cours de ces domaines"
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
