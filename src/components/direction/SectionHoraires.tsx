import { Trash2, Upload } from "lucide-react";
import { libelleSession } from "@/data/sessions";
import { pluriel } from "@/lib/scenario-affichage";
import { useHorairesDirection } from "@/hooks/use-horaires-direction";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";

const dateCourte = (iso: string) =>
  new Date(iso).toLocaleDateString("fr-CA", { day: "numeric", month: "long", year: "numeric" });

// La direction publie les horaires d'une nouvelle session sans passer par un développeur.
export function SectionHoraires() {
  const h = useHorairesDirection();
  return (
    <div className="space-y-6">
      <p className="max-w-2xl text-sm text-muted-foreground">
        Déposez l'horaire publié par HEC au format CSV (une colonne par session, par exemple «
        H-2027 »). Vous vérifiez l'aperçu, puis vous publiez : les recherches des étudiants
        utilisent tout de suite ces horaires au lieu de reprendre ceux de l'an passé.
      </p>
      {h.etat?.estEnMemoire && (
        <p className="rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning-foreground">
          Version locale : les horaires publiés sont effacés au redémarrage du serveur.
        </p>
      )}
      {h.erreur && <BanniereEchec echec={{ titre: "Action refusée", detail: h.erreur }} />}

      <section className="surface space-y-4 p-5">
        <h2 className="font-semibold text-primary">Sessions publiées par la direction</h2>
        {h.etat && h.etat.publiees.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Aucune : le moteur utilise les horaires du catalogue.
          </p>
        )}
        <ul className="divide-y divide-border text-sm">
          {h.etat?.publiees.map((s) => (
            <li key={s.session_id} className="flex items-center justify-between gap-3 py-2">
              <span>
                <span className="font-medium">{libelleSession(s.session_id)}</span>{" "}
                <span className="text-muted-foreground">
                  · {pluriel(s.nombre_groupes, "groupe")} · publiée le {dateCourte(s.importe_le)}
                </span>
              </span>
              <button
                type="button"
                className="rounded p-2 text-muted-foreground hover:text-destructive"
                aria-label={`Retirer les horaires de ${libelleSession(s.session_id)}`}
                disabled={h.estOccupe}
                onClick={() => void h.retirer(s.session_id)}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="surface space-y-4 p-5">
        <h2 className="font-semibold text-primary">Importer un horaire</h2>
        <label className="btn-secondary w-fit cursor-pointer">
          <Upload className="h-4 w-4" /> Choisir le fichier CSV
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            disabled={h.estOccupe}
            onChange={(e) => {
              const fichier = e.target.files?.[0];
              if (fichier) void h.choisirFichier(fichier);
              e.target.value = "";
            }}
          />
        </label>

        {h.apercu && (
          <div className="space-y-4 text-sm">
            {h.apercu.sessions.length === 0 ? (
              <p className="text-muted-foreground">Aucune session avec des horaires lisibles.</p>
            ) : (
              <fieldset className="space-y-2">
                <legend className="font-medium">Sessions à publier</legend>
                {h.apercu.sessions.map((s) => (
                  <label key={s.session_id} className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={h.choisies.includes(s.session_id)}
                      onChange={() => h.basculer(s.session_id)}
                    />
                    <span>
                      <span className="font-medium">{s.libelle}</span> :{" "}
                      {pluriel(s.nombre_cours, "cours", "cours")},{" "}
                      {pluriel(s.nombre_groupes, "groupe")}
                      {s.remplace && (
                        <span className="text-warning-foreground">
                          {" "}
                          · remplace les horaires actuels de cette session
                        </span>
                      )}
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
            {h.apercu.codes_inconnus.length > 0 && (
              <p className="text-muted-foreground">
                Ignorés, absents du catalogue : {h.apercu.codes_inconnus.join(", ")}.
              </p>
            )}
            {h.apercu.erreurs.length > 0 && (
              <details className="rounded-lg bg-warning-soft px-4 py-3 text-warning-foreground">
                <summary className="cursor-pointer">
                  {pluriel(h.apercu.erreurs.length, "horaire illisible", "horaires illisibles")},
                  non importé{h.apercu.erreurs.length > 1 ? "s" : ""}
                </summary>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {h.apercu.erreurs.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              </details>
            )}
            <button
              type="button"
              className="btn-primary"
              disabled={h.estOccupe || h.choisies.length === 0}
              onClick={() => void h.publier()}
            >
              Publier {pluriel(h.choisies.length, "session")}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
