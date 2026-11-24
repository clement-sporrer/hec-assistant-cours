import {
  NOMBRE_COURS_MAX,
  NOMBRE_COURS_MIN,
  type Preferences,
} from "@/domain/etudiant/preferences";
import type { SessionReferentiel } from "@/domain/etudiant/recommandation";
import { Segmente } from "@/components/assistant/champs/Segmente";
import { Compteur } from "@/components/assistant/champs/Compteur";
import { GrilleSemaine } from "@/components/assistant/champs/GrilleSemaine";
import { ECOLE } from "@/data/marque/ecole";

// « Hiver 2027 et Été 2027 : horaire officiel… » : l'étudiant sait avant de chercher si l'horaire est sûr.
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

const plafonner = (valeur: number | null, maximum: number) =>
  valeur === null ? null : Math.min(valeur, maximum);

// L'écran tient en une question : la semaine. La session et le nombre de cours arrivent déjà remplis, sur une
// ligne, et se changent d'un geste.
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
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Segmente
            label="Session visée"
            options={sessions.map((s) => ({ valeur: s.id, libelle: s.libelle }))}
            valeur={sessionCible}
            onChange={setSessionCible}
          />
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <Compteur
              label="Nombre de cours"
              valeur={nombre_cours.valeur}
              min={NOMBRE_COURS_MIN}
              max={NOMBRE_COURS_MAX}
              onChange={changerNombre}
            />
            cours, 3 heures chacun par semaine
          </div>
        </div>
        <p className="mesure text-xs text-muted-foreground">{provenanceDesHoraires(sessions)}</p>
      </div>

      <GrilleSemaine
        plages={preferences.plages_interdites}
        onChange={(plages_interdites) => setPreferences({ plages_interdites })}
      />
    </div>
  );
}
