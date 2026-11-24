import type { EspaceDirection as Espace } from "@/lib/fonctions/direction.functions";
import { PORTEE_IA, type Regle } from "@/domain/direction/regles";
import { useEspaceDirection } from "@/hooks/direction/use-espace-direction";
import { usePorteeDirection } from "@/hooks/direction/use-portee-direction";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { ChoixProgramme } from "@/components/assistant/champs/ChoixProgramme";
import { FormulaireRegle } from "@/components/direction/regles/FormulaireRegle";
import { PrealablesOfficiels } from "@/components/direction/regles/PrealablesOfficiels";
import { ReglesOfficielles } from "@/components/direction/regles/ReglesOfficielles";
import { StructureProgramme } from "@/components/direction/regles/StructureProgramme";
import { TableRegles } from "@/components/direction/regles/TableRegles";
import { Squelette } from "@/components/mise-en-page/Squelette";

// Les trois façons dont une règle existe, dites une fois en tête de section.
const STATUTS_REGLE = [
  { nom: "Ajoutée par vous", sens: "Saisie ici ; vous pouvez la désactiver ou la supprimer." },
  {
    nom: "Publiée par l'école",
    sens: "Lue sur la page officielle et appliquée d'office ; vous pouvez la désactiver.",
  },
  {
    nom: "Proposée, à valider",
    sens: "Lue sur la page officielle ; elle s'applique une fois que vous l'ajoutez.",
  },
] as const;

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
      <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-3">
        {STATUTS_REGLE.map(({ nom, sens }) => (
          <div key={nom}>
            <dt className="font-semibold text-primary">{nom}</dt>
            <dd className="text-muted-foreground">{sens}</dd>
          </div>
        ))}
      </dl>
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
      {!choix.donnees && !choix.erreur && <Squelette message="Chargement du programme…" />}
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
