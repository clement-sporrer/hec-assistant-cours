import { useMemo } from "react";
import { Copy, Download, Share2, X } from "lucide-react";
import { useRouterState } from "@tanstack/react-router";
import type { Scenario } from "@/domain/etudiant/recommandation";
import { THEMES } from "@/data/marque/themes";
import { themeDeLaRecherche } from "@/lib/affichage/theme";
import { horaireEnSvg } from "@/lib/affichage/image-horaire";
import {
  CANAUX,
  LIBELLE_CANAL,
  lienDuCanal,
  texteDuPartage,
  titreDuPartage,
} from "@/lib/fichiers/partage";
import { usePartage } from "@/hooks/partage/use-partage";

// Partager son horaire : une image et le lien de l'outil. Sur téléphone, la feuille de partage du système ;
// sur ordinateur, le choix s'ouvre sur place. Distinct d'« Imprimer », qui produit le document complet.
export function Partager({
  scenario,
  libelleSession,
  lien,
}: {
  scenario: Scenario;
  libelleSession: string;
  // Adresse de l'outil, écrite dans l'image et dans le message.
  lien: string;
}) {
  const titre = titreDuPartage(libelleSession);
  const message = texteDuPartage(scenario, libelleSession, lien);
  // Le thème de l'école, lu dans l'adresse comme pour le site : l'image part aux mêmes couleurs.
  const idTheme = useRouterState({ select: (etat) => themeDeLaRecherche(etat.location.search) });
  // Redessinée seulement quand l'horaire ou le thème change, pas à chaque rendu de l'écran.
  const svg = useMemo(
    () => horaireEnSvg(scenario, libelleSession, lien, THEMES[idTheme]),
    [scenario, libelleSession, lien, idTheme],
  );
  const partage = usePartage(svg, titre, message);
  const { etat } = partage;

  // « contents » : le bouton se range avec les autres actions de l'horaire, le panneau prend la ligne suivante.
  return (
    <div className="contents">
      <button
        type="button"
        className="btn-secondary"
        aria-expanded={etat.etape === "ouvert"}
        onClick={() => void partage.partager()}
      >
        <Share2 className="h-4 w-4" aria-hidden /> Partager
      </button>
      {etat.etape === "ouvert" && (
        <div
          role="group"
          aria-label="Moyens de partage"
          className="entree order-last grid basis-full gap-5 border-t border-border pt-5 sm:grid-cols-[minmax(0,15rem)_1fr]"
        >
          <img
            src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
            alt="Aperçu de l'image de votre horaire"
            className="w-full rounded-lg border border-border"
          />
          <div className="space-y-4">
            <p className="mesure text-sm text-muted-foreground">
              Voici l'image qui part, avec le lien de l'outil. Téléchargez-la ou copiez-la, puis
              envoyez-la où vous voulez.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => void partage.telecharger()}
              >
                <Download className="h-4 w-4" aria-hidden /> Télécharger
              </button>
              <button type="button" className="btn-secondary" onClick={() => void partage.copier()}>
                <Copy className="h-4 w-4" aria-hidden /> Copier l'image
              </button>
              {CANAUX.map((canal) => (
                <a
                  key={canal}
                  className="btn-secondary"
                  href={lienDuCanal(canal, titre, message)}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => partage.compter(canal)}
                >
                  {LIBELLE_CANAL[canal]}
                </a>
              ))}
            </div>
            <button type="button" className="btn-secondary" onClick={partage.fermer}>
              <X className="h-4 w-4" aria-hidden /> Fermer
            </button>
          </div>
        </div>
      )}
      {etat.etape === "fait" && (
        <p role="status" className="order-last basis-full text-sm text-accent">
          {etat.message}
        </p>
      )}
      {etat.etape === "echec" && (
        <p role="alert" className="order-last basis-full text-sm text-destructive">
          {etat.message}
        </p>
      )}
    </div>
  );
}
