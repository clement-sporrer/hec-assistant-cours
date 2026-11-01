import type { Compte, StatistiquesRecherches } from "@/domain/statistiques";
import { DUREE_CONSERVATION_MOIS } from "@/domain/statistiques";
import { OPTIONS_PERIODE } from "@/data/direction";
import { useStatistiques } from "@/hooks/use-statistiques";
import { pluriel } from "@/lib/scenario-affichage";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { Segmente } from "@/components/assistant/champs/Segmente";

const part = (n: number, total: number) => (total === 0 ? 0 : Math.round((n / total) * 100));

function Indicateur({
  libelle,
  valeur,
  detail,
}: {
  libelle: string;
  valeur: string;
  detail?: string;
}) {
  return (
    <div className="surface p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {libelle}
      </p>
      <p className="chiffres mt-1 text-2xl font-bold text-primary">{valeur}</p>
      {detail && <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>}
    </div>
  );
}

function Classement({
  titre,
  aide,
  comptes,
  total,
}: {
  titre: string;
  aide?: string;
  comptes: Compte[];
  total: number;
}) {
  const max = Math.max(1, ...comptes.map((c) => c.nombre));
  return (
    <section className="surface p-5">
      <h3 className="font-semibold text-primary">{titre}</h3>
      {aide && <p className="mt-1 text-xs text-muted-foreground">{aide}</p>}
      {comptes.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">Rien sur la période.</p>
      ) : (
        <ol className="mt-4 space-y-2.5 text-sm">
          {comptes.map((c) => (
            <li key={c.libelle}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-foreground">{c.libelle}</span>
                <span className="chiffres shrink-0 text-muted-foreground">
                  {c.nombre} · {part(c.nombre, total)} %
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-muted">
                <div
                  className="h-1.5 rounded-full bg-accent"
                  style={{ width: `${(c.nombre / max) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Contenu({ s }: { s: StatistiquesRecherches }) {
  if (s.total === 0)
    return (
      <p className="surface p-5 text-sm text-muted-foreground">
        Aucune recherche sur la période : les statistiques apparaissent dès la première.
      </p>
    );
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Indicateur libelle="Recherches" valeur={String(s.total)} />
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
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Classement
          titre="Cours les plus proposés"
          aide="Part des recherches où le cours figure dans au moins un scénario : la demande probable."
          comptes={s.cours_proposes}
          total={s.total}
        />
        <Classement
          titre="Cours retenus par une règle"
          aide="Part des recherches où une règle du programme retire ce cours : une règle trop stricte s'y voit."
          comptes={s.cours_retenus_par_regles}
          total={s.total}
        />
        <Classement
          titre="Ce qui bloque le plus"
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
