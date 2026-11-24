import { LANGUES, type Catalogue } from "@/domain/catalogue";
import type { Preferences } from "@/domain/etudiant/preferences";
import type {
  Ajustement,
  ContexteEtudiant,
  Reponse,
  Requete,
  Scenario,
  SessionResolue,
} from "@/domain/etudiant/recommandation";
import type { Regle } from "@/domain/direction/regles";
import { LIBELLE_LANGUE } from "@/data/libelles";
import { AVERTISSEMENT_COURS_AU_CHOIX_DESS } from "@/data/programmes";
import { catalogueDuProgramme } from "@/server/catalogue/vue-programme";
import { analyserAdmissibilite, CREDITS_PAR_COURS_PRESUMES } from "@/server/moteur/admissibilite";
import { listerAutresCours } from "@/server/moteur/autres-cours";
import { construireBilanBlocs, type BilanBlocs } from "@/server/moteur/bilan/bilan-blocs";
import { aUneSolution, calculer, type Calcul } from "@/server/moteur/composition/calcul";
import { indexerGroupes, type ContexteMoteur } from "@/server/moteur/composition/contexte";
import { resoudreSession } from "@/server/moteur/horaires";
import { diagnostiquer } from "@/server/moteur/diagnostic/diagnostiquer";
import { construireProgression } from "@/server/moteur/bilan/progression";
import { choisirScenariosDistincts, type Combinaison } from "@/server/moteur/composition/recherche";
import { lirePertinence } from "@/server/moteur/pertinence/lecture";
import { decrireCriteres, type PertinenceInterets } from "@/server/moteur/pertinence/types";
import { appliquerRegles, retirerBloques, type ApplicationRegles } from "@/server/moteur/regles";
import { ECOLE } from "@/data/marque/ecole";
import { groupesDuCours } from "@/server/moteur/groupes-du-cours";

const NOMBRE_SCENARIOS = 3;

const AVERTISSEMENT_GROUPES = `Numéros de groupe provisoires : vérifiez-les dans ${ECOLE.portail} avant de vous inscrire.`;
const AVERTISSEMENT_CREDITS = `Crédits par cours absents de la base : ${CREDITS_PAR_COURS_PRESUMES} crédits supposés pour calculer ce qui reste à faire dans chaque bloc.`;
// Les exigences lues (classeur ou pages de hec.ca) sont celles d'une version du programme : un étudiant admis
// une autre année suit la structure de son année d'admission, qui peut différer.
// Vrai quand la version connue (« 2026-2027 ») commence l'année où l'étudiant a été admis.
export const estVersionDeLAdmission = (version: string, anneeAdmission: number | null): boolean =>
  anneeAdmission !== null && version.startsWith(String(anneeAdmission));

export function avertissementVersion(version: string, anneeAdmission: number | null): string {
  if (anneeAdmission === null)
    return `Exigences de la version ${version} du programme. Admis une autre année ? Votre structure peut différer : vérifiez-la dans ${ECOLE.portail}.`;
  if (estVersionDeLAdmission(version, anneeAdmission))
    return `Exigences de la version ${version} du programme, celle de votre année d'admission.`;
  return `Admis en ${anneeAdmission}, vous suivez la structure de votre année d'admission ; seule la version ${version} est connue ici. Vérifiez votre structure dans ${ECOLE.portail}.`;
}
const AVERTISSEMENT_PREALABLES = `Aucun préalable n'est encore saisi par la direction du programme : vérifiez les préalables de chaque cours dans ${ECOLE.portail}.`;

export function versScenario(
  combinaison: Combinaison,
  rang: number,
  bilan: BilanBlocs,
  contexte: ContexteMoteur,
  preferences: Preferences,
): Scenario {
  const cours = combinaison.options.map((o) => ({
    id: o.cours.id,
    code: o.cours.code,
    titre: o.cours.titre,
    credits: o.cours.credits,
    categorie: o.cours.categorie,
    langue: o.cours.langue,
    groupe: o.groupe,
    groupe_id: o.groupe_id,
    lieu: contexte.groupesParCours.get(o.cours.id)?.find((g) => g.id === o.groupe_id)?.lieu ?? null,
    seances: o.seances,
    groupes: groupesDuCours(contexte, preferences, o, combinaison.options),
    raisons: o.evaluation.raisons,
    remarques: o.evaluation.remarques,
    alerte_report: o.evaluation.alerte_report,
  }));
  const credits = cours.map((c) => c.credits);
  return {
    rang,
    score: combinaison.score,
    cours,
    credits_total: credits.every((c) => c !== null) ? credits.reduce((s, c) => s + c!, 0) : null,
    credits_par_bloc: bilan.creditsPrevus(combinaison.options.map((o) => o.cours)),
  };
}

function assouplissements(preferences: Preferences): Ajustement[] {
  const candidats: Ajustement[] = [];
  if (preferences.nombre_cours.imperatif)
    candidats.push({
      libelle: "Accepter moins de cours",
      preferences: {
        ...preferences,
        nombre_cours: { ...preferences.nombre_cours, imperatif: false },
      },
    });
  for (const langue of LANGUES.filter((l) => !preferences.langues.includes(l)))
    candidats.push({
      libelle: `Accepter aussi les cours en ${LIBELLE_LANGUE[langue].toLowerCase()}`,
      preferences: { ...preferences, langues: [...preferences.langues, langue] },
    });
  if (preferences.nombre_obligatoires !== null)
    candidats.push({
      libelle: "Laisser le moteur choisir le nombre d'obligatoires",
      preferences: { ...preferences, nombre_obligatoires: null },
    });
  if (preferences.cours_exclus.length > 0)
    candidats.push({
      libelle: "Remettre les cours écartés",
      preferences: { ...preferences, cours_exclus: [] },
    });
  if (preferences.cours_imposes.length > 0)
    candidats.push({
      libelle: "Ne plus imposer de cours",
      preferences: { ...preferences, cours_imposes: [] },
    });
  return candidats;
}

// Chaque assouplissement est recalculé : on ne propose que ceux qui produisent réellement un scénario.
// Les indisponibilités et les règles du programme ne sont jamais assouplies.
const proposerAjustements = (contexte: ContexteMoteur, preferences: Preferences) =>
  assouplissements(preferences).filter((a) => aUneSolution(contexte, a.preferences));

function listerAvertissements(
  contexte: ContexteMoteur,
  regles: Regle[],
  requete: Requete,
  retenues: Combinaison[],
): string[] {
  const avertissements = [
    avertissementVersion(
      contexte.catalogue.version_programme.annee_reference,
      requete.profil.annee_admission,
    ),
  ];
  if (retenues.some((c) => c.options.some((o) => o.est_groupe_provisoire)))
    avertissements.push(AVERTISSEMENT_GROUPES);
  if (requete.profil.programme === "dess") avertissements.push(AVERTISSEMENT_COURS_AU_CHOIX_DESS);
  if (contexte.admissibilite.estHypotheseCreditsUtilisee)
    avertissements.push(AVERTISSEMENT_CREDITS);
  if (!regles.some((r) => r.est_active && r.type === "prealable"))
    avertissements.push(AVERTISSEMENT_PREALABLES);
  avertissements.push(...avertissementsSujet(contexte, requete, retenues));
  return avertissements;
}

// Le sujet libre et les familles ne doivent jamais être ignorés en silence : on dit s'ils n'ont pas pu être lus
// ou s'ils ne recoupent aucun cours proposé.
function avertissementsSujet(
  contexte: ContexteMoteur,
  requete: Requete,
  retenues: Combinaison[],
): string[] {
  const { interets } = requete.preferences;
  const aDemande = (interets.texte?.trim() ?? "") !== "" || (interets.familles?.length ?? 0) > 0;
  if (!aDemande) return [];
  const pertinences = contexte.pertinences;
  if (!pertinences)
    return [
      "Vos intérêts n'ont pas pu être comparés aux descriptions des cours (descriptions indisponibles) : ils n'influencent pas le classement.",
    ];
  const estProche = retenues.some((c) =>
    c.options.some((o) => lirePertinence(pertinences, o.cours.code).statut === "proche"),
  );
  return estProche
    ? []
    : [
        `Aucun cours proposé ne recoupe ${decrireCriteres(pertinences)} dans sa description publique : ils n'ont pas changé le classement.`,
      ];
}

// Moins de cours que demandé : on diagnostique la demande comme si le nombre était obligatoire.
function expliquerLimites(
  contexte: ContexteMoteur,
  contexteSansRegles: ContexteMoteur,
  preferences: Preferences,
  calcul: Calcul,
) {
  if (calcul.taille >= preferences.nombre_cours.valeur) return [];
  const exacte = { ...preferences, nombre_cours: { ...preferences.nombre_cours, imperatif: true } };
  // La recherche a déjà essayé le nombre demandé sans rien trouver : inutile de la refaire, les options sont
  // les mêmes. Le diagnostic part de cet échec.
  const echec: Calcul = { construites: calcul.construites, combinaisons: [], taille: 0 };
  return diagnostiquer({ contexte, contexteSansRegles, preferences: exacte, calcul: echec });
}

const contexteEtudiant = (
  contexte: ContexteMoteur,
  bilan: BilanBlocs,
  combinaisons: Combinaison[],
): ContexteEtudiant => ({
  parcours_conseille: contexte.progression.parcoursConseille,
  blocs: bilan.blocs,
  est_credits_presumes: bilan.estPresume(
    combinaisons.flatMap((c) => c.options.map((o) => o.cours)),
  ),
});

interface RecommandationTracee {
  reponse: Reponse;
  // Codes des cours que les règles de la direction retirent pour ce dossier : alimente les statistiques anonymes.
  coursRetenusParRegles: string[];
}

export const recommander = (
  catalogue: Catalogue,
  regles: Regle[],
  requete: Requete,
  pertinences: PertinenceInterets | null = null,
): Reponse => recommanderAvecTrace(catalogue, regles, requete, pertinences).reponse;

interface ContextePrepare {
  catalogue: Catalogue;
  session: SessionResolue;
  contexte: ContexteMoteur;
  // Même dossier sans les règles de la direction : sert seulement à dire si ce sont elles qui bloquent.
  contexteSansRegles: ContexteMoteur;
  application: ApplicationRegles;
}

// Tout ce qui ne dépend que du dossier, de la session et des règles, avant toute recherche de combinaison.
export function preparerContexte(
  catalogueComplet: Catalogue,
  regles: Regle[],
  requete: Requete,
  pertinences: PertinenceInterets | null = null,
): ContextePrepare | { message: string } {
  const catalogue = catalogueDuProgramme(catalogueComplet, requete.profil.programme);
  const session = resoudreSession(catalogue, requete.session_cible);
  if (!session) return { message: "Aucun horaire publié pour cette saison dans la base de cours." };
  const { profil } = requete;
  const admissibiliteCatalogue = analyserAdmissibilite(catalogue, profil);
  const application = appliquerRegles(catalogue, profil, admissibiliteCatalogue, regles);
  const admissibilite = retirerBloques(admissibiliteCatalogue, application);
  const contexte: ContexteMoteur = {
    catalogue,
    session,
    groupesParCours: indexerGroupes(catalogue, session.session_source.id),
    admissibilite,
    regles: application,
    pertinences,
    progression: construireProgression(catalogue, profil, admissibilite, session.saison),
  };
  return {
    catalogue,
    session,
    contexte,
    contexteSansRegles: {
      ...contexte,
      admissibilite: admissibiliteCatalogue,
      regles: { bloques: [], concomitants: new Map() },
    },
    application,
  };
}

export function recommanderAvecTrace(
  catalogueComplet: Catalogue,
  regles: Regle[],
  requete: Requete,
  pertinences: PertinenceInterets | null = null,
): RecommandationTracee {
  const prepare = preparerContexte(catalogueComplet, regles, requete, pertinences);
  if ("message" in prepare)
    return { reponse: { statut: "erreur", message: prepare.message }, coursRetenusParRegles: [] };
  const { catalogue, session, contexte, contexteSansRegles, application } = prepare;
  const { profil, preferences } = requete;
  const calcul = calculer(contexte, preferences);
  const bilan = construireBilanBlocs(catalogue, profil);
  const tracer = (reponse: Reponse) => ({
    reponse,
    coursRetenusParRegles: application.bloques.map((b) => b.code),
  });

  if (calcul.combinaisons.length === 0) {
    return tracer({
      statut: "aucune_solution",
      session,
      programme: profil.programme,
      cheminement: profil.cheminement,
      blocages: diagnostiquer({ contexte, contexteSansRegles, preferences, calcul }),
      ajustements: proposerAjustements(contexte, preferences),
      contexte: contexteEtudiant(contexte, bilan, []),
    });
  }
  const retenues = choisirScenariosDistincts(calcul.combinaisons, NOMBRE_SCENARIOS);
  return tracer({
    statut: "scenarios_disponibles",
    session,
    programme: profil.programme,
    cheminement: profil.cheminement,
    scenarios: retenues.map((c, i) => versScenario(c, i + 1, bilan, contexte, preferences)),
    autres_cours: listerAutresCours(calcul.combinaisons, retenues),
    limites: expliquerLimites(contexte, contexteSansRegles, preferences, calcul),
    avertissements: listerAvertissements(contexte, regles, requete, retenues),
    contexte: contexteEtudiant(contexte, bilan, retenues),
  });
}
