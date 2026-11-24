import type { Catalogue } from "@/domain/catalogue";
import type { DemandeAjustement, Scenario } from "@/domain/etudiant/recommandation";
import type { Regle } from "@/domain/direction/regles";
import { construireBilanBlocs } from "@/server/moteur/bilan/bilan-blocs";
import { critereScenario } from "@/server/moteur/composition/calcul";
import { construireOptions } from "@/server/moteur/composition/options";
import { preparerContexte, versScenario } from "@/server/moteur/recommander";
import { estCombinaisonPermise, type Option } from "@/server/moteur/composition/recherche";

export type ResultatAjustement =
  { statut: "ajuste"; scenario: Scenario } | { statut: "refuse"; message: string };

const REFUS_COMBINAISON =
  "Cet horaire ne respecte plus les règles du programme ou vos contraintes : choisissez un autre groupe.";

// Un horaire changé à la main (un autre groupe pour un cours) repasse par les mêmes filtres que la recherche :
// indisponibilités, langues et règles du programme, chevauchements, plafonds de crédits. Rien n'est deviné :
// un groupe que la recherche n'aurait pas pu proposer est refusé avec sa raison.
export function ajusterHoraire(
  catalogueComplet: Catalogue,
  regles: Regle[],
  demande: DemandeAjustement,
): ResultatAjustement {
  const prepare = preparerContexte(catalogueComplet, regles, demande.requete);
  if ("message" in prepare) return { statut: "refuse", message: prepare.message };
  const { contexte, catalogue } = prepare;
  const { preferences, profil } = demande.requete;
  const options = construireOptions(contexte, preferences).options;
  const parGroupe = new Map(options.map((o) => [o.groupe_id, o]));

  const choisies: Option[] = [];
  for (const id of demande.groupes) {
    const option = parGroupe.get(id);
    if (!option) {
      const groupe = catalogue.groupes.find((g) => g.id === id);
      const cours = groupe && catalogue.cours.find((c) => c.id === groupe.cours_id);
      return {
        statut: "refuse",
        message: cours
          ? `Le groupe ${groupe.numero ?? id} de ${cours.code} n'est pas permis : il tombe sur une indisponibilité, dans une langue non choisie, ou le cours n'est pas ouvert pour vous.`
          : `Groupe inconnu pour cette session : ${id}.`,
      };
    }
    choisies.push(option);
  }
  const limites = {
    plafonds: contexte.admissibilite.plafonds,
    creditsProgramme: contexte.admissibilite.creditsProgramme,
  };
  if (!estCombinaisonPermise(choisies, limites, critereScenario(contexte, preferences)))
    return { statut: "refuse", message: REFUS_COMBINAISON };

  const combinaison = {
    options: choisies,
    score: choisies.reduce((s, o) => s + o.evaluation.score, 0),
  };
  const bilan = construireBilanBlocs(catalogue, profil);
  return {
    statut: "ajuste",
    scenario: versScenario(combinaison, demande.rang, bilan, contexte, preferences),
  };
}
