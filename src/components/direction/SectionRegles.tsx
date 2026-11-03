import type { EspaceDirection as Espace } from "@/lib/direction.functions";
import { PORTEE_IA, type Regle } from "@/domain/regles";
import { useEspaceDirection } from "@/hooks/use-espace-direction";
import { usePorteeDirection } from "@/hooks/use-portee-direction";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { ChoixProgramme } from "@/components/assistant/champs/ChoixProgramme";
import { FormulaireRegle } from "@/components/direction/FormulaireRegle";
import { PrealablesOfficiels } from "@/components/direction/PrealablesOfficiels";
import { ReglesOfficielles } from "@/components/direction/ReglesOfficielles";
import { StructureProgramme } from "@/components/direction/StructureProgramme";
import { TableRegles } from "@/components/direction/TableRegles";
import { Squelette } from "@/components/mise-en-page/Squelette";

const memeLien = (a: Regle, b: Regle) =>
  a.cours === b.cours && a.type === b.type && a.requis === b.requis;

export function SectionRegles({ espace }: { espace: Espace }) {
  const gestion = useEspaceDirection(espace.regles);
  const choix = usePorteeDirection({ cours: espace.cours, parcours: [], reglesOfficielles: [] });
  const reglesDuProgramme = gestion.regles.filter((r) => r.programme === choix.portee);
  const officielles = choix.donnees?.reglesOfficielles ?? [];
  // Une désactivation d'officielle se lit dans la liste des officielles, pas parmi les règles saisies.
  const saisies = reglesDuProgramme.filter(
    (r) => r.est_active || !officielles.some((o) => memeLien(o, r)),
  );
  return (
    <div className="space-y-6">
      <p className="max-w-2xl text-sm text-muted-foreground">
        Ces règles s'ajoutent au catalogue du programme choisi. Chaque modification s'applique tout
        de suite aux prochaines recherches de ses étudiants. Désactiver une règle la garde en
        mémoire sans l'appliquer.
      </p>
      <section className="space-y-2" aria-label="Programme">
        <h2 className="text-sm font-semibold text-primary">Programme</h2>
        <ChoixProgramme
          programmes={espace.programmes}
          valeur={choix.programme}
          onChange={choix.setProgramme}
        />
        {choix.portee === PORTEE_IA && (
          <p className="text-xs text-muted-foreground">
            Les règles s'appliquent ensemble à la M. Sc., au D.E.S.S. et au microprogramme en
            intelligence d'affaires.
          </p>
        )}
      </section>
      {espace.estStockageTemporaire && (
        <p className="rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning-foreground">
          Version de démonstration : vos modifications s'appliquent tout de suite, mais sont
          effacées au prochain redémarrage du serveur. Les règles de départ reviennent alors.
        </p>
      )}
      {(gestion.erreur ?? choix.erreur) && (
        <BanniereEchec
          echec={{ titre: "Action refusée", detail: (gestion.erreur ?? choix.erreur)! }}
        />
      )}
      {!choix.donnees && !choix.erreur && (
        <Squelette message="Chargement du programme…" lignes={4} />
      )}
      {choix.donnees && (
        <>
          <TableRegles
            regles={saisies}
            cours={choix.donnees.cours}
            estOccupe={gestion.estOccupe}
            onBasculer={(id) => void gestion.basculer(id)}
            onSupprimer={(id) => void gestion.supprimer(id)}
          />
          <StructureProgramme parcours={choix.donnees.parcours} />
          <ReglesOfficielles
            officielles={officielles}
            reglesDuProgramme={reglesDuProgramme}
            cours={choix.donnees.cours}
            estOccupe={gestion.estOccupe}
            onBasculer={(r) => void gestion.basculerOfficielle({ ...r, programme: choix.portee })}
          />
          {choix.portee === PORTEE_IA && (
            <PrealablesOfficiels
              prealables={espace.prealablesOfficiels}
              regles={reglesDuProgramme}
              estOccupe={gestion.estOccupe}
              onAjouter={gestion.ajouter}
            />
          )}
          <FormulaireRegle
            key={choix.portee}
            programme={choix.portee}
            cours={choix.donnees.cours}
            estOccupe={gestion.estOccupe}
            onAjouter={gestion.ajouter}
          />
        </>
      )}
    </div>
  );
}
