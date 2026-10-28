import { LANGUES, type Catalogue } from "@/domain/catalogue";
import type { Preferences } from "@/domain/preferences";
import type {
  Ajustement,
  ContexteEtudiant,
  Reponse,
  Requete,
  Scenario,
} from "@/domain/recommandation";
import type { Regle } from "@/domain/regles";
import { LIBELLE_LANGUE } from "@/data/libelles";
import {
  analyserAdmissibilite,
  CATEGORIES_OBLIGATOIRES,
  CREDITS_PAR_COURS_PRESUMES,
} from "@/server/moteur/admissibilite";
import type { ContexteMoteur } from "@/server/moteur/contexte";
import { resoudreSession } from "@/server/moteur/horaires";
import { construireOptions, type OptionsConstruites } from "@/server/moteur/options";
import { construireProgression } from "@/server/moteur/progression";
import {
  choisirScenariosDistincts,
  enumererCombinaisons,
  type Combinaison,
  type Option,
} from "@/server/moteur/recherche";
import { appliquerRegles, retirerBloques } from "@/server/moteur/regles";

export const NOMBRE_SCENARIOS = 3;

const AVERTISSEMENT_GROUPES =
  "Numéros de groupe provisoires : vérifiez-les dans HEC en ligne avant de vous inscrire.";
const AVERTISSEMENT_CREDITS = `Crédits par cours absents de la base : ${CREDITS_PAR_COURS_PRESUMES} crédits supposés pour calculer ce qui reste à faire dans chaque bloc.`;
const AVERTISSEMENT_PREALABLES =
  "Aucun préalable n'est encore saisi par la direction du programme : vérifiez les préalables de chaque cours dans HEC en ligne.";

interface Calcul {
  construites: OptionsConstruites;
  combinaisons: Combinaison[];
  taille: number;
}

type Critere = (choisies: Option[]) => boolean;

// Concomitant : un cours n'entre dans un scénario qu'avec ses cours requis la même session.
function critereConcomitants(contexte: ContexteMoteur): Critere | null {
  const { concomitants } = contexte.regles;
  if (concomitants.size === 0) return null;
  return (choisies) => {
    const cles = new Set(choisies.map((o) => o.cle));
    return choisies.every((o) =>
      (concomitants.get(o.cle) ?? []).every((requis) => cles.has(requis)),
    );
  };
}

// Contraintes sur le scénario entier : règles concomitantes, domaine obligatoire, nombre d'obligatoires choisi.
function critereScenario(contexte: ContexteMoteur, preferences: Preferences) {
  const criteres: Critere[] = [];
  const concomitants = critereConcomitants(contexte);
  if (concomitants) criteres.push(concomitants);
  const { domaines, imperatif } = preferences.interets;
  if (imperatif && domaines.length > 0)
    criteres.push((choisies) =>
      choisies.some((o) => o.cours.domaine !== null && domaines.includes(o.cours.domaine)),
    );
  const nombreObligatoires = preferences.nombre_obligatoires;
  if (nombreObligatoires !== null)
    criteres.push(
      (choisies) =>
        choisies.filter((o) => CATEGORIES_OBLIGATOIRES.includes(o.cours.categorie)).length ===
        nombreObligatoires,
    );
  if (criteres.length === 0) return undefined;
  return (choisies: Option[]) => criteres.every((critere) => critere(choisies));
}

// Cherche la taille demandée ; si elle n'est pas obligatoire, descend jusqu'à trouver au moins un scénario.
function calculer(contexte: ContexteMoteur, preferences: Preferences): Calcul {
  const construites = construireOptions(contexte, preferences);
  const demandee = preferences.nombre_cours.valeur;
  const tailleMin = preferences.nombre_cours.imperatif ? demandee : 1;
  const estAcceptable = critereScenario(contexte, preferences);
  for (let taille = demandee; taille >= tailleMin; taille--) {
    const combinaisons = enumererCombinaisons(
      construites.options,
      taille,
      contexte.admissibilite.plafonds,
      estAcceptable,
    );
    if (combinaisons.length > 0) return { construites, combinaisons, taille };
  }
  return { construites, combinaisons: [], taille: 0 };
}

function versScenario(combinaison: Combinaison, rang: number): Scenario {
  const cours = combinaison.options.map((o) => ({
    id: o.cours.id,
    code: o.cours.code,
    titre: o.cours.titre,
    credits: o.cours.credits,
    categorie: o.cours.categorie,
    domaine: o.cours.domaine,
    langue: o.cours.langue,
    groupe: o.groupe,
    seances: o.seances,
    raisons: o.evaluation.raisons,
    remarques: o.evaluation.remarques,
  }));
  const credits = cours.map((c) => c.credits);
  return {
    rang,
    score: combinaison.score,
    cours,
    credits_total: credits.every((c) => c !== null) ? credits.reduce((s, c) => s + c!, 0) : null,
  };
}

function decrireBlocages(
  calcul: Calcul,
  contexte: ContexteMoteur,
  preferences: Preferences,
): string[] {
  const { construites } = calcul;
  const blocages: string[] = [];
  if (contexte.admissibilite.admissibles.length === 0)
    blocages.push("Aucun cours restant n'est admissible pour votre cheminement.");
  if (contexte.regles.bloques.length > 0)
    blocages.push(
      `${contexte.regles.bloques.length} cours attendent un préalable fixé par le programme.`,
    );
  if (construites.nombreSansHoraire > 0)
    blocages.push(
      `${construites.nombreSansHoraire} cours admissibles ne sont pas offerts à la session ${contexte.session.session_source.libelle}.`,
    );
  if (construites.nombreExclusLangue > 0)
    blocages.push(
      `${construites.nombreExclusLangue} cours sont dans une langue que vous n'avez pas cochée.`,
    );
  if (construites.nombreExclusPlages > 0)
    blocages.push(
      `${construites.nombreExclusPlages} cours n'ont aucun groupe hors de vos indisponibilités.`,
    );
  if (contexte.regles.concomitants.size > 0)
    blocages.push(
      "Certains cours doivent être suivis avec leur cours concomitant la même session.",
    );
  if (preferences.interets.imperatif && preferences.interets.domaines.length > 0)
    blocages.push("Chaque scénario doit contenir un cours de vos domaines obligatoires.");
  if (preferences.nombre_obligatoires !== null)
    blocages.push(
      `Chaque scénario doit contenir exactement ${preferences.nombre_obligatoires} cours obligatoires.`,
    );
  if (blocages.length === 0)
    blocages.push(
      "Les cours compatibles se chevauchent ou dépassent les crédits restants de leur bloc.",
    );
  return blocages;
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
  if (preferences.interets.imperatif)
    candidats.push({
      libelle: "Rendre vos domaines souhaités plutôt qu'obligatoires",
      preferences: { ...preferences, interets: { ...preferences.interets, imperatif: false } },
    });
  return candidats;
}

// Chaque assouplissement est recalculé : on ne propose que ceux qui produisent réellement un scénario.
// Les indisponibilités et les règles du programme ne sont jamais assouplies.
const proposerAjustements = (contexte: ContexteMoteur, preferences: Preferences) =>
  assouplissements(preferences).filter(
    (a) => calculer(contexte, a.preferences).combinaisons.length > 0,
  );

function listerAvertissements(contexte: ContexteMoteur, regles: Regle[]): string[] {
  const avertissements = [AVERTISSEMENT_GROUPES];
  if (contexte.admissibilite.estHypotheseCreditsUtilisee)
    avertissements.push(AVERTISSEMENT_CREDITS);
  if (!regles.some((r) => r.est_active && r.type === "prealable"))
    avertissements.push(AVERTISSEMENT_PREALABLES);
  return avertissements;
}

const contexteEtudiant = (contexte: ContexteMoteur): ContexteEtudiant => ({
  parcours_conseille: contexte.progression.parcoursConseille,
});

export function recommander(catalogue: Catalogue, regles: Regle[], requete: Requete): Reponse {
  const session = resoudreSession(catalogue, requete.session_cible);
  if (!session)
    return {
      statut: "erreur",
      message: "Aucun horaire publié pour cette saison dans la base de cours.",
    };

  const { profil, preferences } = requete;
  const admissibiliteCatalogue = analyserAdmissibilite(catalogue, profil);
  const application = appliquerRegles(catalogue, profil, admissibiliteCatalogue, regles);
  const admissibilite = retirerBloques(admissibiliteCatalogue, application);
  const contexte: ContexteMoteur = {
    catalogue,
    session,
    admissibilite,
    regles: application,
    progression: construireProgression(catalogue, profil, admissibilite, session.saison),
  };
  const calcul = calculer(contexte, preferences);

  if (calcul.combinaisons.length === 0) {
    return {
      statut: "aucune_solution",
      session,
      cheminement: profil.cheminement,
      blocages: decrireBlocages(calcul, contexte, preferences),
      ajustements: proposerAjustements(contexte, preferences),
      contexte: contexteEtudiant(contexte),
    };
  }
  return {
    statut: "scenarios_disponibles",
    session,
    cheminement: profil.cheminement,
    scenarios: choisirScenariosDistincts(calcul.combinaisons, NOMBRE_SCENARIOS).map((c, i) =>
      versScenario(c, i + 1),
    ),
    avertissements: listerAvertissements(contexte, regles),
    contexte: contexteEtudiant(contexte),
  };
}
