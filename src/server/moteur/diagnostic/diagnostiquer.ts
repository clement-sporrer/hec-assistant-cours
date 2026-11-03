import type { Blocage } from "@/domain/recommandation";
import { CREDITS_PAR_COURS_PRESUMES, type CreditsProgramme } from "@/server/moteur/admissibilite";
import {
  conflitsInevitables,
  coursCandidats,
  plafondsAtteints,
  resumer,
} from "@/server/moteur/diagnostic/descriptions";
import {
  pisteCoursExclus,
  pisteCoursImposes,
  pisteIndisponibilites,
  pisteInterets,
  pisteLangues,
  pisteNombreCours,
  pisteNombreObligatoires,
  pisteOffre,
  pisteRegles,
  type Etat,
  type Piste,
} from "@/server/moteur/diagnostic/pistes";

const AUCUN_ADMISSIBLE: Blocage = {
  cause:
    "Aucun cours qu'il vous reste n'est ouvert à votre dossier (cheminement ou blocs de crédits déjà complets).",
  details: [],
  est_decisif: false,
};

// Le programme est complet côté cours : rien à assouplir, aucun cours de plus ne compterait.
function programmeComplet(credits: CreditsProgramme): Blocage {
  const details = [`${credits.faits} crédits faits sur ${credits.total}`];
  if (credits.reserves > 0)
    details.push(`${credits.reserves} crédits gardés pour le mémoire, le projet ou le stage`);
  return {
    cause: `Vos cours atteignent déjà les ${credits.total} crédits du programme : un cours de plus ne compterait pas.`,
    details,
    est_decisif: false,
  };
}

// Aucune contrainte de l'étudiant en jeu : ce sont les horaires et les blocs de crédits eux-mêmes.
function conflitsSeuls(etat: Etat): Blocage {
  const candidats = coursCandidats(etat.calcul.construites.options);
  return {
    cause: "Les cours possibles se chevauchent ou dépassent les crédits restants de leur bloc.",
    details: resumer([
      ...conflitsInevitables(candidats),
      ...plafondsAtteints(etat.contexte, candidats, etat.preferences.nombre_cours.valeur),
    ]),
    est_decisif: false,
  };
}

// Ordre d'affichage à décisivité égale : d'abord ce que l'étudiant a choisi lui-même.
const PISTES = [
  pisteCoursImposes,
  pisteNombreCours,
  pisteNombreObligatoires,
  pisteInterets,
  pisteCoursExclus,
  pisteLangues,
  pisteIndisponibilites,
  pisteRegles,
];

const versBlocage = (piste: Piste, estDecisif: boolean): Blocage => ({
  cause: piste.cause,
  details: piste.details,
  est_decisif: estDecisif,
});

// Explique pourquoi l'horaire demandé n'existe pas : chaque contrainte active est levée seule puis recalculée.
// Celles dont le retrait suffit sont décisives et passent en tête ; les autres réduisent aussi le choix.
export function diagnostiquer(etat: Etat): Blocage[] {
  const { admissibles, creditsProgramme } = etat.contexte.admissibilite;
  if (creditsProgramme !== null && creditsProgramme.restants < CREDITS_PAR_COURS_PRESUMES)
    return [programmeComplet(creditsProgramme)];
  if (admissibles.length === 0) return [AUCUN_ADMISSIBLE];
  const blocages = PISTES.map((piste) => piste(etat))
    .filter((p): p is Piste => p !== null)
    .map((p) => versBlocage(p, p.estDecisif()));
  const decisifs = blocages.filter((b) => b.est_decisif);
  const autres = blocages.filter((b) => !b.est_decisif);
  // Sans contrainte décisive, l'offre de la session fait partie de l'explication.
  const offre = decisifs.length === 0 ? pisteOffre(etat) : null;
  const explication = [...decisifs, ...autres, ...(offre ? [versBlocage(offre, false)] : [])];
  return explication.length > 0 ? explication : [conflitsSeuls(etat)];
}
