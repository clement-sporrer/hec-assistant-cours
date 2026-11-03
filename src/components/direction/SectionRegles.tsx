import type { EspaceDirection as Espace } from "@/lib/direction.functions";
import { useEspaceDirection } from "@/hooks/use-espace-direction";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { FormulaireRegle } from "@/components/direction/FormulaireRegle";
import { PrealablesOfficiels } from "@/components/direction/PrealablesOfficiels";
import { TableRegles } from "@/components/direction/TableRegles";

export function SectionRegles({ espace }: { espace: Espace }) {
  const gestion = useEspaceDirection(espace.regles);
  return (
    <div className="space-y-6">
      <p className="max-w-2xl text-sm text-muted-foreground">
        Ces règles s'ajoutent au catalogue. Chaque modification s'applique tout de suite aux
        prochaines recherches des étudiants. Désactiver une règle la garde en mémoire sans
        l'appliquer.
      </p>
      {espace.estStockageTemporaire && (
        <p className="rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning-foreground">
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
      <PrealablesOfficiels
        prealables={espace.prealablesOfficiels}
        regles={gestion.regles}
        estOccupe={gestion.estOccupe}
        onAjouter={gestion.ajouter}
      />
      <FormulaireRegle
        cours={espace.cours}
        estOccupe={gestion.estOccupe}
        onAjouter={gestion.ajouter}
      />
    </div>
  );
}
