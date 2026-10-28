import { NOMBRE_COURS_MAX, NOMBRE_COURS_MIN, type Preferences } from "@/domain/preferences";
import { Champ } from "@/components/assistant/etapes/Champ";
import { Compteur } from "@/components/assistant/champs/Compteur";
import { GrilleSemaine } from "@/components/assistant/champs/GrilleSemaine";
import { Interrupteur } from "@/components/assistant/champs/Interrupteur";

const AU_CHOIX = "";

const plafonner = (valeur: number | null, maximum: number) =>
  valeur === null ? null : Math.min(valeur, maximum);

export function EtapeSemaine({
  preferences,
  setPreferences,
}: {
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
      <Champ titre="Combien de cours ?">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <Compteur
            label="Nombre de cours"
            valeur={nombre_cours.valeur}
            min={NOMBRE_COURS_MIN}
            max={NOMBRE_COURS_MAX}
            onChange={changerNombre}
          />
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            dont obligatoires
            <select
              className="field w-auto py-2!"
              value={nombre_obligatoires ?? AU_CHOIX}
              onChange={(e) =>
                setPreferences({
                  nombre_obligatoires: e.target.value === AU_CHOIX ? null : Number(e.target.value),
                })
              }
            >
              <option value={AU_CHOIX}>au mieux</option>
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
            libelle="Ce nombre est un minimum ferme"
            aide="Sinon, l'assistant peut proposer moins de cours si l'horaire ne permet pas plus."
            valeur={nombre_cours.imperatif}
            onChange={(imperatif) =>
              setPreferences({ nombre_cours: { ...nombre_cours, imperatif } })
            }
          />
        </div>
      </Champ>

      <Champ
        titre="Quand pouvez-vous suivre des cours ?"
        aide="Cliquez sur une case : une fois pour « à éviter », deux fois pour « indisponible ». Aucun cours ne sera placé sur une case indisponible."
      >
        <GrilleSemaine
          plages={preferences.plages_interdites}
          onChange={(plages_interdites) => setPreferences({ plages_interdites })}
        />
      </Champ>
    </div>
  );
}
