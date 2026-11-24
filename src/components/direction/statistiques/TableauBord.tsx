import type { StatistiquesRecherches } from "@/domain/direction/statistiques";
import { DUREE_CONSERVATION_MOIS } from "@/domain/direction/statistiques";
import { OPTIONS_PERIODE } from "@/data/direction/direction";
import { useStatistiques } from "@/hooks/direction/use-statistiques";
import { pluriel } from "@/lib/affichage/scenario-affichage";
import { formaterDuree } from "@/lib/texte/duree-affichage";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { Segmente } from "@/components/assistant/champs/Segmente";
import { BandeauIndicateurs, Classement, Indicateur } from "@/components/direction/Indicateurs";
import { part } from "@/lib/affichage/proportions";

function Contenu({ s }: { s: StatistiquesRecherches }) {
  if (s.total === 0)
    return (
      <p className="surface p-5 text-sm text-muted-foreground">
        Aucune recherche sur la période : les statistiques apparaissent dès la première.
      </p>
    );
  return (
    <div className="space-y-6">
      <BandeauIndicateurs>
        <Indicateur estPrincipal libelle="Recherches" valeur={String(s.total)} />
        <Indicateur
          libelle="Profils créés"
          valeur={s.profils_crees === null ? "Indisponible" : String(s.profils_crees)}
          detail="Un par appareil, sans dossier gardé"
        />
        <Indicateur
          libelle="Horaire gardé"
          valeur={`${part(s.scenarios_gardes, s.total)} %`}
          detail={pluriel(s.scenarios_gardes, "clic")}
        />
        <Indicateur
          libelle="Préalable évité"
          valeur={`${part(s.prealables_evites, s.total)} %`}
          detail="Cours retenu faute de préalable"
        />
        <Indicateur
          libelle="Sans solution"
          valeur={`${part(s.sans_solution, s.total)} %`}
          detail={pluriel(s.sans_solution, "recherche")}
        />
        <Indicateur
          libelle="Horaire incomplet"
          valeur={`${part(s.incompletes, s.total)} %`}
          detail="Moins de cours que demandé"
        />
        <Indicateur
          libelle="Arrivée au premier horaire"
          valeur={
            s.duree_premier_horaire_mediane_s === null
              ? "Indisponible"
              : formaterDuree(s.duree_premier_horaire_mediane_s)
          }
          detail={`Médiane sur ${pluriel(s.duree_premier_horaire_mesures, "première visite", "premières visites")}`}
        />
      </BandeauIndicateurs>
      <h2 className="sr-only">Classements</h2>
      <div className="grid gap-6 lg:grid-cols-2">
        <Classement
          titre="Cours les plus proposés"
          aide="Part des recherches où le cours figure dans au moins un horaire proposé : la demande probable."
          comptes={s.cours_proposes}
          total={s.total}
        />
        <Classement
          titre="Cours retenus par une règle"
          ton="alerte"
          aide="Part des recherches où une règle du programme retire ce cours : une règle trop stricte s'y voit."
          comptes={s.cours_retenus_par_regles}
          total={s.total}
        />
        <Classement
          titre="Ce qui bloque le plus"
          ton="alerte"
          aide="Contraintes décisives quand l'horaire demandé est impossible ou incomplet."
          comptes={s.causes_decisives}
          total={s.total}
        />
        <div className="space-y-6">
          <Classement titre="Sessions visées" comptes={s.par_session} total={s.total} />
          <Classement titre="Programmes" comptes={s.par_programme} total={s.total} />
        </div>
      </div>
    </div>
  );
}

// Ce que les étudiants cherchent, sans rien savoir de qui ils sont.
export function TableauBord() {
  const { periode, setPeriode, statistiques, erreur, estOccupe } = useStatistiques();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-2xl text-sm text-muted-foreground">
          Chaque recherche laisse une trace anonyme : programme, session visée, cours proposés,
          cours retenus et blocages. Aucun relevé, aucun cours réussi, aucune adresse IP. Traces
          supprimées après {DUREE_CONSERVATION_MOIS} mois.
        </p>
        <Segmente
          label="Période"
          options={OPTIONS_PERIODE}
          valeur={periode}
          onChange={setPeriode}
        />
      </div>
      {erreur && <BanniereEchec echec={{ titre: "Statistiques indisponibles", detail: erreur }} />}
      <div className="transition-opacity aria-busy:opacity-60" aria-busy={estOccupe}>
        {statistiques && <Contenu s={statistiques} />}
      </div>
    </div>
  );
}
