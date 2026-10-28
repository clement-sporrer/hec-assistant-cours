import { LogOut } from "lucide-react";
import type { EspaceDirection as Espace } from "@/lib/direction.functions";
import { useEspaceDirection } from "@/hooks/use-espace-direction";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { FormulaireRegle } from "@/components/direction/FormulaireRegle";
import { TableRegles } from "@/components/direction/TableRegles";

export function EspaceDirection({
  espace,
  onDeconnecter,
}: {
  espace: Espace;
  onDeconnecter: () => void;
}) {
  const gestion = useEspaceDirection(espace.regles);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-primary">Règles du programme</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Ces règles s'ajoutent au catalogue. Chaque modification s'applique tout de suite aux
            prochaines recherches des étudiants. Désactiver une règle la garde en mémoire sans
            l'appliquer.
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={onDeconnecter}>
          <LogOut className="h-4 w-4" /> Se déconnecter
        </button>
      </div>
      {espace.estStockageTemporaire && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Version de démonstration : vos modifications s'appliquent tout de suite, mais sont
          effacées au prochain redémarrage du serveur. Les règles de départ reviennent alors.
        </p>
      )}
      {gestion.erreur && (
        <BanniereEchec echec={{ titre: "Action refusée", detail: gestion.erreur }} />
      )}
      <TableRegles
        regles={gestion.regles}
        cours={espace.cours}
        estOccupe={gestion.estOccupe}
        onBasculer={(id) => void gestion.basculer(id)}
        onSupprimer={(id) => void gestion.supprimer(id)}
      />
      <FormulaireRegle
        cours={espace.cours}
        estOccupe={gestion.estOccupe}
        onAjouter={gestion.ajouter}
      />
    </div>
  );
}
