import { Printer } from "lucide-react";
import type { DemandeCours, RapportSession as Rapport } from "@/domain/statistiques";
import { SESSIONS_CIBLES, libelleSession } from "@/data/sessions";
import { useRapportSession } from "@/hooks/use-rapport-session";
import { dateCourte } from "@/lib/dates";
import { pluriel } from "@/lib/scenario-affichage";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { Segmente } from "@/components/assistant/champs/Segmente";
import { BandeauIndicateurs, Classement, Indicateur } from "@/components/direction/Indicateurs";
import { part } from "@/lib/proportions";
import { ECOLE } from "@/data/ecole";
import { NOM_PRODUIT } from "@/data/produit";

const OPTIONS_SESSION = SESSIONS_CIBLES.map((s) => ({ valeur: s.id, libelle: s.libelle }));

const depassePlaces = (d: DemandeCours) => d.places !== null && d.recherches > d.places;

function TableDemande({ demande, relevees }: { demande: DemandeCours[]; relevees: string | null }) {
  return (
    <section className="surface p-5">
      <h2 className="font-semibold text-primary">Demande et places publiées</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Recherches où le cours figure dans au moins un horaire proposé, à côté de la capacité totale
        de ses groupes
        {relevees ? `, relevée dans ${ECOLE.portail} le ${dateCourte(relevees)}` : ""}. Une
        recherche n'est pas un étudiant : un même étudiant peut chercher plusieurs fois. Le chiffre
        signale une tendance, pas un effectif.
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="py-2 pr-4 font-semibold">Cours</th>
              <th className="py-2 pr-4 text-right font-semibold">Recherches</th>
              <th className="py-2 pr-4 text-right font-semibold">Groupes</th>
              <th className="py-2 pr-4 text-right font-semibold">Places</th>
              <th className="py-2 font-semibold">À surveiller</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {demande.map((d) => (
              <tr key={d.code}>
                <td className="py-2 pr-4">
                  <span className="chiffres font-semibold">{d.code}</span>{" "}
                  {d.titre ?? <span className="text-muted-foreground">titre inconnu</span>}
                </td>
                <td className="chiffres py-2 pr-4 text-right">{d.recherches}</td>
                <td className="chiffres py-2 pr-4 text-right">{d.groupes || "aucun"}</td>
                <td className="chiffres py-2 pr-4 text-right">{d.places ?? "non publiées"}</td>
                <td className="py-2 text-xs">
                  {depassePlaces(d) && "Plus de recherches que de places"}
                  {d.groupes === 0 && "Aucun groupe publié pour cette session"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Contenu({ r }: { r: Rapport }) {
  if (r.total === 0)
    return (
      <p className="surface p-5 text-sm text-muted-foreground">
        Aucune recherche ne vise {libelleSession(r.session_id)} sur les 12 derniers mois.
      </p>
    );
  const periode =
    r.premiere_recherche && r.derniere_recherche
      ? `du ${dateCourte(r.premiere_recherche)} au ${dateCourte(r.derniere_recherche)}`
      : "";
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        {pluriel(r.total, "recherche")} visant {libelleSession(r.session_id)}, {periode}. Rapport
        produit le {dateCourte(r.genere_le)}.
      </p>
      <BandeauIndicateurs>
        <Indicateur estPrincipal libelle="Recherches servies" valeur={String(r.total)} />
        <Indicateur
          libelle="Horaire gardé"
          valeur={`${part(r.scenarios_gardes, r.total)} %`}
          detail={pluriel(r.scenarios_gardes, "clic")}
        />
        <Indicateur
          libelle="Préalable évité"
          valeur={`${part(r.prealables_evites, r.total)} %`}
          detail="Cours retenu faute de préalable"
        />
        <Indicateur
          libelle="Sans solution"
          valeur={`${part(r.sans_solution, r.total)} %`}
          detail={pluriel(r.sans_solution, "recherche")}
        />
        <Indicateur
          libelle="Horaire incomplet"
          valeur={`${part(r.incompletes, r.total)} %`}
          detail="Moins de cours que demandé"
        />
      </BandeauIndicateurs>
      <TableDemande demande={r.demande} relevees={r.places_relevees_le} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Classement
          titre="Cours retenus par une règle"
          ton="alerte"
          aide="Part des recherches où une règle du programme retire ce cours."
          comptes={r.cours_retenus_par_regles}
          total={r.total}
        />
        <Classement
          titre="Ce qui bloque le plus"
          ton="alerte"
          aide="Contraintes décisives quand l'horaire demandé est impossible ou incomplet."
          comptes={r.causes_decisives}
          total={r.total}
        />
      </div>
      <section className="border-t border-border pt-5 text-sm">
        <h2 className="font-semibold text-primary">Coût et données</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
          <li>Aucun coût par recherche : le moteur ne fait appel à aucun modèle de langage.</li>
          <li>
            Aucune donnée du dossier des étudiants n'est conservée : ni relevé, ni cours réussis, ni
            adresse IP. Traces anonymes supprimées après 12 mois.
          </li>
        </ul>
      </section>
    </div>
  );
}

// Le document que la direction transmet en fin de période d'inscription.
export function RapportSession() {
  const { session, setSession, rapport, erreur, estOccupe } = useRapportSession();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <p className="max-w-2xl text-sm text-muted-foreground">
          Le bilan d'une session à transmettre : ce que les étudiants ont cherché, face aux places
          publiées, et ce qui les a bloqués.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Segmente
            label="Session"
            options={OPTIONS_SESSION}
            valeur={session}
            onChange={setSession}
          />
          <button type="button" className="btn-secondary" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Imprimer
          </button>
        </div>
        <p className="w-full text-xs text-muted-foreground">
          Pour l'envoyer : Imprimer, puis Enregistrer en PDF.
        </p>
      </div>
      <p className="hidden text-sm font-semibold text-primary print:block">
        {NOM_PRODUIT} · Rapport de session · {libelleSession(session)}
      </p>
      {erreur && <BanniereEchec echec={{ titre: "Rapport indisponible", detail: erreur }} />}
      <div className="transition-opacity aria-busy:opacity-60" aria-busy={estOccupe}>
        {rapport && <Contenu r={rapport} />}
      </div>
    </div>
  );
}
