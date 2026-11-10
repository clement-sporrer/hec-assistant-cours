import { Copy, Download, Share2 } from "lucide-react";
import type { Scenario } from "@/domain/recommandation";
import { horaireEnSvg } from "@/lib/image-horaire";
import { CANAUX, LIBELLE_CANAL, lienDuCanal, texteDuPartage, titreDuPartage } from "@/lib/partage";
import { usePartage } from "@/hooks/use-partage";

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
  const partage = usePartage(horaireEnSvg(scenario, libelleSession, lien), titre, message);
  const { etat } = partage;

  return (
    <div className="space-y-3 print:hidden">
      <button type="button" className="btn-primary" onClick={() => void partage.partager()}>
        <Share2 className="h-4 w-4" aria-hidden /> Partager mon horaire
      </button>
      {etat.etape === "ouvert" && (
        <div
          role="group"
          aria-label="Moyens de partage"
          className="space-y-3 rounded-xl border border-border bg-card p-4"
        >
          <p className="text-sm text-muted-foreground">
            L'image de votre horaire, avec le lien de l'outil. Téléchargez-la ou copiez-la, puis
            envoyez-la où vous voulez (Instagram compris).
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void partage.telecharger()}
            >
              <Download className="h-4 w-4" aria-hidden /> Télécharger l'image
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
          <button
            type="button"
            className="text-sm font-semibold text-muted-foreground underline"
            onClick={partage.fermer}
          >
            Fermer
          </button>
        </div>
      )}
      {etat.etape === "fait" && (
        <p role="status" className="text-sm text-accent-strong">
          {etat.message}
        </p>
      )}
      {etat.etape === "echec" && (
        <p role="alert" className="text-sm text-destructive">
          {etat.message}
        </p>
      )}
    </div>
  );
}
