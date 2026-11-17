import type { CoursPropose } from "@/domain/recommandation";
import { ECOLE } from "@/data/ecole";
import { jourLabel } from "@/data/libelles";
import { useFicheCours } from "@/hooks/use-fiche-cours";
import { Feuille } from "@/components/mise-en-page/Feuille";
import { Squelette } from "@/components/mise-en-page/Squelette";
import { GroupesDuCours } from "@/components/assistant/resultats/GroupesDuCours";

// La fiche d'un cours, ouverte au clic sur le calendrier ou sur son titre : ses groupes cette session (pour
// changer de séances) et la description publiée par l'école quand elle existe, sinon on le dit.
// Dans une feuille : elle monte du bas au téléphone, Échap et le bouton ferment, le focus revient au cours.
export function FicheCours({
  cours,
  onFermer,
  onChoisirGroupe,
  estOccupe,
  erreurAjustement,
}: {
  cours: CoursPropose | null;
  onFermer: () => void;
  onChoisirGroupe: (groupeId: string) => void;
  estOccupe: boolean;
  erreurAjustement: string | null;
}) {
  const { fiche, erreur, estOccupe: estChargement } = useFicheCours(cours?.code ?? null);

  return (
    <Feuille
      estOuverte={cours !== null}
      onFermer={onFermer}
      idTitre="fiche-cours-titre"
      libelleFermer="Fermer la fiche"
      titre={
        cours && (
          <>
            <span className="chiffres">{cours.code}</span> {cours.titre}
          </>
        )
      }
    >
      {cours && (
        <div className="space-y-4">
          <p className="chiffres text-sm text-muted-foreground">
            {cours.seances.map((s) => `${jourLabel(s.jour_iso)} ${s.debut} à ${s.fin}`).join(", ")}
            {cours.groupe && ` · groupe ${cours.groupe}`}
            {cours.lieu && ` · ${cours.lieu}`}
          </p>
          <GroupesDuCours
            groupes={cours.groupes}
            estOccupe={estOccupe}
            onChoisir={onChoisirGroupe}
          />
          {erreurAjustement && (
            <p role="alert" className="text-sm text-warning-foreground">
              {erreurAjustement}
            </p>
          )}
          <h3 className="text-sm font-semibold text-foreground">Description</h3>
          {estChargement && <Squelette message="Chargement de la description…" lignes={4} />}
          {erreur && <p className="text-sm text-warning-foreground">{erreur}</p>}
          {!estChargement && !erreur && fiche && (
            <>
              <div className="space-y-3 text-sm leading-relaxed">
                {fiche.description.split("\n").map((paragraphe) => (
                  <p key={paragraphe}>{paragraphe}</p>
                ))}
              </div>
              {fiche.url && (
                <a
                  href={fiche.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block text-sm font-semibold text-primary underline"
                >
                  Fiche complète sur {ECOLE.source}
                </a>
              )}
            </>
          )}
          {!estChargement && !erreur && !fiche && (
            <p className="text-sm text-muted-foreground">
              Aucune description publiée par {ECOLE.nom} pour ce cours.
            </p>
          )}
        </div>
      )}
    </Feuille>
  );
}
