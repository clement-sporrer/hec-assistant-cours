import type {
  RemplissageCours,
  RemplissageSession,
  SignalRemplissage,
} from "@/domain/direction/remplissage";
import { ECOLE } from "@/data/marque/ecole";
import { libelleSession } from "@/data/sessions";
import { dateCourte } from "@/lib/texte/dates";
import { part } from "@/lib/affichage/proportions";
import { pluriel } from "@/lib/affichage/scenario-affichage";
import { BandeauIndicateurs, Indicateur } from "@/components/direction/Indicateurs";

const LIBELLE_SIGNAL: Record<SignalRemplissage, string> = {
  sature: "Complet : plus une place",
  sous_utilise: "Moins de la moitié des places prises",
  equilibre: "",
  non_mesure: "Places non publiées",
};

const TON_SIGNAL: Record<SignalRemplissage, string> = {
  sature: "font-semibold text-destructive",
  sous_utilise: "font-semibold text-warning-foreground",
  equilibre: "",
  non_mesure: "text-muted-foreground",
};

function Jauge({ cours }: { cours: RemplissageCours }) {
  if (cours.inscrits === null || cours.places === null)
    return <span className="text-xs text-muted-foreground">effectif non publié</span>;
  const taux = part(cours.inscrits, cours.places);
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-24 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div
          className={`h-full ${cours.signal === "sous_utilise" ? "bg-ambre" : "bg-accent"}`}
          style={{ width: `${Math.min(taux, 100)}%` }}
        />
      </div>
      <span className="chiffres whitespace-nowrap text-xs">{taux} %</span>
    </div>
  );
}

function Table({ cours }: { cours: RemplissageCours[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th className="py-2 pr-4 font-semibold">Cours</th>
            <th className="py-2 pr-4 text-right font-semibold">Groupes</th>
            <th className="py-2 pr-4 text-right font-semibold">Inscrits</th>
            <th className="py-2 pr-4 text-right font-semibold">Places</th>
            <th className="py-2 pr-4 font-semibold">Remplissage</th>
            <th className="py-2 font-semibold">À surveiller</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {cours.map((c) => (
            <tr key={c.code}>
              <td className="py-2 pr-4">
                <span className="chiffres font-semibold">{c.code}</span>{" "}
                {c.titre ?? <span className="text-muted-foreground">titre inconnu</span>}
                {c.est_obligatoire && (
                  <span className="ml-2 text-xs font-semibold text-accent">Obligatoire</span>
                )}
              </td>
              <td className="chiffres py-2 pr-4 text-right">
                {c.groupes}
                {c.groupes_complets > 0 && (
                  <span className="block text-xs text-muted-foreground">
                    dont {pluriel(c.groupes_complets, "complet")}
                  </span>
                )}
              </td>
              <td className="chiffres py-2 pr-4 text-right">{c.inscrits ?? ""}</td>
              <td className="chiffres py-2 pr-4 text-right">{c.places ?? ""}</td>
              <td className="py-2 pr-4">
                <Jauge cours={c} />
              </td>
              <td className={`py-2 text-xs ${TON_SIGNAL[c.signal]}`}>{LIBELLE_SIGNAL[c.signal]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Un programme pour une session : chiffres clés, puis inscrits et places de chaque cours.
export function RemplissageDuProgramme({ r }: { r: RemplissageSession }) {
  if (r.cours.length === 0)
    return (
      <p className="surface p-5 text-sm text-muted-foreground">
        Aucun groupe publié pour ce programme à la session {libelleSession(r.session_id)}.
      </p>
    );
  const satures = r.cours.filter((c) => c.signal === "sature");
  const sousUtilises = r.cours.filter((c) => c.signal === "sous_utilise");
  return (
    <div className="space-y-6">
      <BandeauIndicateurs>
        <Indicateur
          estPrincipal
          libelle="Places prises"
          valeur={r.places > 0 ? `${part(r.inscrits, r.places)} %` : "non publié"}
          detail={`${r.inscrits} inscrits pour ${r.places} places`}
        />
        <Indicateur
          libelle="Cours complets"
          valeur={String(satures.length)}
          detail={`dont ${pluriel(satures.filter((c) => c.est_obligatoire).length, "obligatoire")}`}
        />
        <Indicateur
          libelle="Cours sous la moitié"
          valeur={String(sousUtilises.length)}
          detail="Moins de 50 % des places prises"
        />
        <Indicateur
          libelle="Groupes"
          valeur={String(r.groupes)}
          detail={`dont ${pluriel(r.groupes_complets, "complet")} avec liste d'attente`}
        />
      </BandeauIndicateurs>
      <section className="surface p-5">
        <h2 className="font-semibold text-primary">Inscriptions par cours</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Places relevées dans {ECOLE.portail} le {dateCourte(r.releve_le)}. Un cours et sa version
          anglaise forment une ligne. Un groupe en liste d'attente est complet : l'école n'en publie
          plus l'effectif, il n'entre donc pas dans les inscrits. Un cours partagé avec d'autres
          programmes compte tous ses inscrits, pas seulement les vôtres.
        </p>
        <div className="mt-4">
          <Table cours={r.cours} />
        </div>
      </section>
    </div>
  );
}
