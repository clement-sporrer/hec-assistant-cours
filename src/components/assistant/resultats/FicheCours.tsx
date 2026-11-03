import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import type { CoursPropose } from "@/domain/recommandation";
import { ECOLE } from "@/data/ecole";
import { jourLabel } from "@/data/libelles";
import { useFicheCours } from "@/hooks/use-fiche-cours";
import { Squelette } from "@/components/mise-en-page/Squelette";
import { GroupesDuCours } from "@/components/assistant/resultats/GroupesDuCours";

// La fiche d'un cours, ouverte au clic sur le calendrier ou sur son titre : ses groupes cette session (pour
// changer de séances) et la description publiée par l'école quand elle existe, sinon on le dit.
// Fenêtre native : Échap et le bouton ferment, le focus revient au cours.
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
  const fenetre = useRef<HTMLDialogElement>(null);
  const { fiche, erreur, estOccupe: estChargement } = useFicheCours(cours?.code ?? null);

  useEffect(() => {
    const dialogue = fenetre.current;
    if (!dialogue) return;
    if (cours && !dialogue.open) dialogue.showModal();
    if (!cours && dialogue.open) dialogue.close();
  }, [cours]);

  return (
    <dialog
      ref={fenetre}
      onClose={onFermer}
      onClick={(e) => e.target === e.currentTarget && onFermer()}
      aria-labelledby="fiche-cours-titre"
      className="m-auto w-[min(36rem,calc(100vw-2rem))] rounded-lg border border-border bg-card p-0 text-foreground shadow-[var(--shadow-actif)] backdrop:bg-primary/40"
    >
      {cours && (
        <div className="space-y-4 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id="fiche-cours-titre" className="text-lg font-bold text-primary">
              <span className="chiffres">{cours.code}</span> {cours.titre}
            </h2>
            <button
              type="button"
              onClick={onFermer}
              aria-label="Fermer la fiche"
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-primary"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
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
    </dialog>
  );
}
