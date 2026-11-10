import { NOMBRE_COURS_MAX, NOMBRE_COURS_MIN, type Preferences } from "@/domain/preferences";
import type { SessionReferentiel } from "@/domain/recommandation";
import { Champ } from "@/components/assistant/etapes/Champ";
import { Segmente } from "@/components/assistant/champs/Segmente";
import { Compteur } from "@/components/assistant/champs/Compteur";
import { GrilleSemaine } from "@/components/assistant/champs/GrilleSemaine";
import { Interrupteur } from "@/components/assistant/champs/Interrupteur";
import { ECOLE } from "@/data/ecole";

// « Hiver 2027 et Été 2027 : horaire officiel… » : l'étudiant sait avant de choisir si l'horaire est sûr.
function provenanceDesHoraires(sessions: SessionReferentiel[]): string {
  const officielles = sessions.filter((s) => s.est_horaire_officiel).map((s) => s.libelle);
  const estimees = sessions
    .filter((s) => !s.est_horaire_officiel && s.source_libelle)
    .map((s) => `${s.libelle} : estimé d'après ${s.source_libelle}`);
  const parties = [];
  if (officielles.length > 0)
    parties.push(`${officielles.join(" et ")} : horaire officiel de ${ECOLE.portail}`);
  return [...parties, ...estimees].join(". ") + ".";
}

const AU_CHOIX = "";

const plafonner = (valeur: number | null, maximum: number) =>
  valeur === null ? null : Math.min(valeur, maximum);

export function EtapeSemaine({
  sessions,
  sessionCible,
  setSessionCible,
  preferences,
  setPreferences,
}: {
  sessions: SessionReferentiel[];
  sessionCible: string | null;
  setSessionCible: (session: string) => void;
  preferences: Preferences;
  setPreferences: (p: Partial<Preferences>) => void;
}) {
  const { nombre_cours, nombre_obligatoires } = preferences;
  const changerNombre = (valeur: number) =>
    setPreferences({
      nombre_cours: { ...nombre_cours, valeur },
      // Le nombre d'obligatoires ne peut pas dépasser le nombre de cours.
      nombre_obligatoires: plafonner(nombre_obligatoires, valeur),
    });

  return (
    <div className="space-y-9">
      <Champ titre="Pour quelle session ?" aide={provenanceDesHoraires(sessions)}>
        <Segmente
          label="Session visée"
          options={sessions.map((s) => ({ valeur: s.id, libelle: s.libelle }))}
          valeur={sessionCible}
          onChange={setSessionCible}
        />
      </Champ>

      <Champ
        titre="Combien de cours cette session ?"
        aide="Un cours de 3 crédits, c'est une séance de 3 heures par semaine, souvent deux en été."
      >
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <Compteur
            label="Nombre de cours"
            valeur={nombre_cours.valeur}
            min={NOMBRE_COURS_MIN}
            max={NOMBRE_COURS_MAX}
            onChange={changerNombre}
          />
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            dont cours obligatoires
            <select
              className="field w-auto py-2!"
              value={nombre_obligatoires ?? AU_CHOIX}
              onChange={(e) =>
                setPreferences({
                  nombre_obligatoires: e.target.value === AU_CHOIX ? null : Number(e.target.value),
                })
              }
            >
              <option value={AU_CHOIX}>autant que possible</option>
              {Array.from({ length: nombre_cours.valeur + 1 }, (_, n) => (
                <option key={n} value={n}>
                  exactement {n}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="max-w-md pt-1">
          <Interrupteur
            libelle="Exactement ce nombre, pas moins"
            aide="Sinon, Credo peut en proposer moins si votre semaine ne permet pas plus, et vous dit pourquoi."
            valeur={nombre_cours.imperatif}
            onChange={(imperatif) =>
              setPreferences({ nombre_cours: { ...nombre_cours, imperatif } })
            }
          />
        </div>
      </Champ>

      <Champ
        titre="Sur quelles plages souhaitez-vous suivre vos cours ?"
        aide="Tout est libre au départ : ne marquez que ce qui vous gêne. Un clic sur un créneau : à éviter. Deux clics : indisponible. Trois : de nouveau libre."
      >
        <GrilleSemaine
          plages={preferences.plages_interdites}
          onChange={(plages_interdites) => setPreferences({ plages_interdites })}
        />
      </Champ>
    </div>
  );
}
