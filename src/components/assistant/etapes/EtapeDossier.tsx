import { CHEMINEMENTS } from "@/domain/catalogue";
import { PROGRAMMES, SAISONS_ENTREE } from "@/domain/profil";
import type { Referentiel, SessionReferentiel } from "@/domain/recommandation";
import { LIBELLE_CHEMINEMENT } from "@/data/libelles";
import { DESCRIPTION_PROGRAMME, LIBELLE_PROGRAMME } from "@/data/programmes";
import type { Brouillon } from "@/components/assistant/etapes/brouillon";
import { Champ } from "@/components/assistant/etapes/Champ";
import { ImportReleve } from "@/components/assistant/champs/ImportReleve";
import { Interrupteur } from "@/components/assistant/champs/Interrupteur";
import { ListeCoursFaits } from "@/components/assistant/champs/ListeCoursFaits";
import { Segmente } from "@/components/assistant/champs/Segmente";

const DESCRIPTION_CHEMINEMENT = {
  THESIS: "Recherche encadrée, peu de cours à option",
  PROJECT: "Projet appliqué, davantage de cours à option",
} as const;

// « Hiver 2027 et Été 2027 : horaire officiel… » : l'étudiant sait avant de choisir si l'horaire est sûr.
function provenanceDesHoraires(sessions: SessionReferentiel[]): string {
  const officielles = sessions.filter((s) => s.est_horaire_officiel).map((s) => s.libelle);
  const estimees = sessions
    .filter((s) => !s.est_horaire_officiel && s.source_libelle)
    .map((s) => `${s.libelle} : estimé d'après ${s.source_libelle}`);
  const parties = [];
  if (officielles.length > 0)
    parties.push(`${officielles.join(" et ")} : horaire officiel de HEC en ligne`);
  return [...parties, ...estimees].join(". ") + ".";
}
const OPTIONS_ENTREE = SAISONS_ENTREE.map((s) => ({
  valeur: s,
  libelle: s === "automne" ? "À l'automne" : "À l'hiver",
}));

export function EtapeDossier({
  referentiel,
  brouillon,
  set,
  ajouterCoursFaits,
}: {
  referentiel: Referentiel;
  brouillon: Brouillon;
  set: (b: Partial<Brouillon>) => void;
  ajouterCoursFaits: (ids: string[]) => void;
}) {
  const estMsc = brouillon.programme === "msc";
  // Après un import, la liste sert à vérifier ; sans relevé, à tout cocher soi-même.
  const estListeVisible = brouillon.est_sans_releve || brouillon.cours_reussis.length > 0;

  return (
    <div className="space-y-9">
      <Champ titre="Pour quelle session ?" aide={provenanceDesHoraires(referentiel.sessions)}>
        <Segmente
          label="Session visée"
          options={referentiel.sessions.map((s) => ({ valeur: s.id, libelle: s.libelle }))}
          valeur={brouillon.session_cible}
          onChange={(session_cible) => set({ session_cible })}
        />
      </Champ>

      <Champ titre="Votre programme" aide="En intelligence d'affaires.">
        <div role="radiogroup" aria-label="Programme" className="grid gap-3 sm:grid-cols-3">
          {PROGRAMMES.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={brouillon.programme === p}
              onClick={() => set({ programme: p })}
              className="tuile"
            >
              <span className="font-semibold text-primary">{LIBELLE_PROGRAMME[p]}</span>
              <span className="text-sm text-muted-foreground">{DESCRIPTION_PROGRAMME[p]}</span>
            </button>
          ))}
        </div>
      </Champ>

      {estMsc && (
        <Champ titre="Votre cheminement">
          <div role="radiogroup" aria-label="Cheminement" className="grid gap-3 sm:grid-cols-2">
            {CHEMINEMENTS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={brouillon.cheminement === c}
                onClick={() => set({ cheminement: c })}
                className="tuile"
              >
                <span className="font-semibold text-primary">{LIBELLE_CHEMINEMENT[c]}</span>
                <span className="text-sm text-muted-foreground">{DESCRIPTION_CHEMINEMENT[c]}</span>
              </button>
            ))}
          </div>
        </Champ>
      )}

      <Champ
        titre="Cours déjà faits ou en cours"
        aide="Ils ne vous seront pas proposés. La version française ou anglaise compte."
      >
        {!brouillon.est_sans_releve && <ImportReleve onCoursReconnus={ajouterCoursFaits} />}
        <Interrupteur
          libelle="Cocher mes cours moi-même, sans relevé"
          aide="Cochez les cours réussis ou en cours. Vous commencez le programme ? Ne cochez rien."
          valeur={brouillon.est_sans_releve}
          onChange={(est_sans_releve) => set({ est_sans_releve })}
        />
        {estListeVisible && (
          <ListeCoursFaits
            cours={referentiel.cours}
            programme={brouillon.programme}
            cheminement={brouillon.cheminement}
            coursFaits={brouillon.cours_reussis}
            onChange={(cours_reussis) => set({ cours_reussis })}
          />
        )}
      </Champ>

      {estMsc && (
        <>
          <Champ
            titre="Entrée dans le programme"
            aide="Facultatif. Affiche la recommandation du programme pour votre parcours."
          >
            <Segmente
              label="Saison d'entrée"
              options={OPTIONS_ENTREE}
              valeur={brouillon.saison_entree}
              onChange={(saison_entree) => set({ saison_entree })}
            />
          </Champ>

          <Interrupteur
            libelle="Ma lettre d'admission exige le cours 20712"
            aide="Créer et exploiter des bases de données. Il passera alors en priorité."
            valeur={brouillon.est_preparation_exigee}
            onChange={(est_preparation_exigee) => set({ est_preparation_exigee })}
          />
        </>
      )}
    </div>
  );
}
