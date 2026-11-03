import type { Scenario, SessionResolue } from "@/domain/recommandation";
import type { FicheCours } from "@/domain/fiche-cours";
import { ECOLE } from "@/data/ecole";
import { jourLabel } from "@/data/libelles";
import { MENTION_SOURCE, NOM_PRODUIT } from "@/data/produit";
import { CalendrierSemaine } from "@/components/assistant/resultats/CalendrierSemaine";

export type ModeImpression = "horaire" | "avec_fiches";

const seancesEnTexte = (c: Scenario["cours"][number]) =>
  c.seances.map((s) => `${jourLabel(s.jour_iso)} ${s.debut} à ${s.fin}`).join(", ");

const dateDuJour = () =>
  new Date().toLocaleDateString("fr-CA", { day: "numeric", month: "long", year: "numeric" });

// Le document imprimé, invisible à l'écran : une page lettre US avec la semaine et le tableau des cours,
// puis, sur demande, une fiche par cours. Rien d'interactif, rien qui dépende de la largeur de l'écran.
export function ImpressionHoraire({
  scenario,
  lettre,
  session,
  titreProgramme,
  mode,
  fiches,
}: {
  scenario: Scenario;
  lettre: string;
  session: SessionResolue;
  titreProgramme: string;
  mode: ModeImpression;
  fiches: Record<string, FicheCours | null> | null;
}) {
  return (
    <article className="impression hidden text-[10.5pt] leading-snug text-black print:block">
      <header className="flex items-end justify-between gap-6 border-b-2 border-primary pb-2">
        <div>
          <p className="text-[9pt] font-semibold uppercase tracking-wider text-primary">
            {NOM_PRODUIT}
          </p>
          <h1 className="text-[20pt] font-bold leading-tight text-primary">
            Horaire {lettre} · {session.libelle}
          </h1>
          <p className="text-[9.5pt]">{titreProgramme}</p>
        </div>
        <p className="text-right text-[9pt] text-neutral-600">
          Imprimé le {dateDuJour()}
          {scenario.credits_total !== null && (
            <>
              <br />
              {scenario.cours.length} cours · {scenario.credits_total} crédits
            </>
          )}
        </p>
      </header>

      <div className="mt-4">
        <CalendrierSemaine cours={scenario.cours} />
      </div>

      <table className="mt-5 w-full border-collapse text-left text-[9.5pt]">
        <thead>
          <tr className="border-b border-neutral-400 text-[8.5pt] uppercase tracking-wide text-neutral-600">
            <th className="py-1 pr-3 font-semibold">Cours</th>
            <th className="py-1 pr-3 font-semibold">Séances</th>
            <th className="py-1 pr-3 font-semibold">Groupe</th>
            <th className="py-1 font-semibold">Lieu</th>
          </tr>
        </thead>
        <tbody>
          {scenario.cours.map((c) => (
            <tr key={c.id} className="border-b border-neutral-200 align-top">
              <td className="py-1.5 pr-3">
                <span className="chiffres font-bold">{c.code}</span> {c.titre}
              </td>
              <td className="chiffres py-1.5 pr-3">{seancesEnTexte(c)}</td>
              <td className="chiffres py-1.5 pr-3">{c.groupe ?? "à confirmer"}</td>
              <td className="py-1.5">{c.lieu ?? "non publié"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mt-3 text-[8.5pt] text-neutral-600">
        À vérifier dans {ECOLE.portail} avant l'inscription : groupes, horaires et préalables.
        {session.est_horaire_simule && ` Horaire estimé d'après ${session.session_source.libelle}.`}
      </p>

      {mode === "avec_fiches" && (
        <section className="fiches-impression">
          <h2 className="mb-3 border-b-2 border-primary pb-1 text-[14pt] font-bold text-primary">
            Les cours de l'horaire {lettre}
          </h2>
          {scenario.cours.map((c) => {
            const fiche = fiches?.[c.code] ?? null;
            return (
              <section key={c.id} className="fiche-impression mb-5">
                <h3 className="text-[12pt] font-bold text-primary">
                  <span className="chiffres">{c.code}</span> {c.titre}
                </h3>
                <p className="chiffres mb-1.5 text-[9pt] text-neutral-600">
                  {[seancesEnTexte(c), c.groupe && `groupe ${c.groupe}`, c.lieu]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {fiche ? (
                  fiche.description.split("\n").map((p) => (
                    <p key={p} className="mb-1.5">
                      {p}
                    </p>
                  ))
                ) : (
                  <p className="text-neutral-600">
                    Aucune description publiée par {ECOLE.nom} pour ce cours.
                  </p>
                )}
              </section>
            );
          })}
        </section>
      )}

      <footer className="mt-4 border-t border-neutral-300 pt-1.5 text-[8pt] text-neutral-500">
        {MENTION_SOURCE}
      </footer>
    </article>
  );
}
