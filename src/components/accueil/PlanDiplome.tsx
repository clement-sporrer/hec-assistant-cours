import { CalendarClock } from "lucide-react";
import type { Plan, ReportCours } from "@/domain/plan";
import { pluriel } from "@/lib/scenario-affichage";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { Interrupteur } from "@/components/assistant/champs/Interrupteur";

const prixDuReport = (r: ReportCours) => {
  if (r.sessions_de_plus === null) return "le reporter empêche de finir dans l'horizon du plan";
  if (r.sessions_de_plus === 0) return "peut attendre sans retarder la fin";
  return `le reporter retarde la fin de ${pluriel(r.sessions_de_plus, "session")}`;
};

// Jusqu'à la fin des cours : une session après l'autre, avec ce que coûte un report. Tout vient du moteur.
export function PlanDiplome({
  plan,
  erreur,
  estOccupe,
  estEteInclus,
  onEteInclus,
}: {
  plan: Plan | null;
  erreur: string | null;
  estOccupe: boolean;
  estEteInclus: boolean;
  onEteInclus: (valeur: boolean) => void;
}) {
  return (
    <section className="surface space-y-5 p-5" aria-labelledby="plan-diplome">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="plan-diplome" className="flex items-center gap-2 font-semibold text-primary">
            <CalendarClock className="h-4 w-4" aria-hidden /> Jusqu'à la fin des cours
          </h2>
          {plan && (
            <p className="mt-1 text-sm text-foreground">
              {plan.fin_des_cours
                ? `Fin des cours estimée : ${plan.fin_des_cours.libelle}`
                : "Le plan ne finit pas avec les cours connus de l'outil."}
              {plan.credits_activite_restants > 0 &&
                `, puis ${plan.credits_activite_restants} crédits de mémoire, projet ou stage.`}
            </p>
          )}
        </div>
        <div className="max-w-xs">
          <Interrupteur
            libelle="Je suis aussi des cours l'été"
            valeur={estEteInclus}
            onChange={onEteInclus}
          />
        </div>
      </div>

      {erreur && <BanniereEchec echec={{ titre: "Plan indisponible", detail: erreur }} />}
      {!plan && !erreur && (
        <p role="status" className="text-sm text-muted-foreground">
          Calcul du plan…
        </p>
      )}
      {plan && (
        <div className="space-y-4 transition-opacity aria-busy:opacity-60" aria-busy={estOccupe}>
          {plan.credits_sans_cours_connus > 0 && (
            <p className="rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning-foreground">
              {plan.credits_sans_cours_connus} crédits restent sans cours connus de l'outil : une
              partie du programme n'est pas publiée sur ses pages (spécialisation, cours au choix).
            </p>
          )}
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {plan.sessions.map((s) => (
              <li key={s.id} className="rounded-xl border border-border p-4">
                <p className="text-sm font-semibold text-primary">
                  {s.libelle}
                  {s.est_horaire_simule && (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      horaire estimé
                    </span>
                  )}
                </p>
                {s.cours.length === 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">{s.raison_vide}</p>
                ) : (
                  <ul className="mt-2 space-y-1 text-sm">
                    {s.cours.map((c) => (
                      <li key={c.code}>
                        <span className="chiffres font-semibold">{c.code}</span> {c.titre}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
          {plan.reports.length > 0 && (
            <div className="space-y-1 text-sm">
              <h3 className="font-semibold">Et si je reporte un cours de la première session ?</h3>
              <ul className="space-y-0.5 text-muted-foreground">
                {plan.reports.map((r) => (
                  <li key={r.code}>
                    <span className="chiffres font-medium text-foreground">{r.code}</span>{" "}
                    {prixDuReport(r)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <ul className="list-disc space-y-0.5 pl-5 text-xs text-muted-foreground">
            {plan.hypotheses.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
