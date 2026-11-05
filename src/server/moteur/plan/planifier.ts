import type { Catalogue } from "@/domain/catalogue";
import type { CoursBilan } from "@/domain/bilan";
import type { Plan, PlanDemande, ReportCours, SessionPlanifiee } from "@/domain/plan";
import type { Regle } from "@/domain/regles";
import { libelleSession } from "@/data/sessions";
import { catalogueDuProgramme } from "@/server/catalogue/vue-programme";
import { analyserAdmissibilite } from "@/server/moteur/admissibilite";
import type { PertinenceInterets } from "@/server/moteur/pertinence/types";
import { preparerContexte } from "@/server/moteur/recommander";
import { calculer } from "@/server/moteur/calcul";
import { choisirScenariosDistincts } from "@/server/moteur/recherche";
import { sessionsFutures } from "@/server/moteur/plan/sessions-futures";

// Horizon du plan : au-delà, le plan dit qu'il ne finit pas plutôt que d'inventer la suite.
export const SESSIONS_PLANIFIEES_MAX = 9;
// Deux sessions vides de suite : plus rien ne se débloque, inutile de continuer.
const SESSIONS_VIDES_MAX = 2;

export const HYPOTHESE_OFFRE =
  "Au-delà des sessions publiées, l'offre reprend celle de la même saison la plus récente : les cours, groupes et horaires peuvent changer.";
export const HYPOTHESE_GLOUTONNE =
  "Chaque session prend le meilleur horaire du moment, sans revenir sur les choix d'avant : un autre ordre peut finir plus tôt.";

interface Etat {
  cours_reussis: string[];
  sessions: SessionPlanifiee[];
  vides_de_suite: number;
}

// Ce qui reste après le plan : fini quand plus aucun crédit de cours ne reste, ou plus aucun cours connu à prendre.
const coursRestants = (catalogue: Catalogue, demande: PlanDemande, reussis: string[]) => {
  const admissibilite = analyserAdmissibilite(
    catalogueDuProgramme(catalogue, demande.profil.programme),
    { ...demande.profil, cours_reussis: reussis },
  );
  const credits = admissibilite.creditsProgramme;
  const estSansCours = admissibilite.admissibles.length === 0;
  return {
    estFini: estSansCours || (credits !== null && credits.restants === 0),
    activite: credits?.reserves ?? 0,
    // Crédits encore exigés alors qu'aucun cours connu de l'outil ne peut les donner (structure incomplète).
    sansCoursConnus: estSansCours && credits !== null ? credits.restants : 0,
  };
};

const RAISON_SANS_HORAIRE =
  "Aucun horaire possible avec vos contraintes cette session : lancez une recherche sur cette session pour voir ce qui bloque.";

// Le meilleur horaire de la session, sans le diagnostic complet d'une recherche : le plan n'en a pas besoin.
function planifierSession(
  catalogue: Catalogue,
  regles: Regle[],
  demande: PlanDemande,
  session: string,
  etat: Etat,
  exclus: string[],
  pertinences: PertinenceInterets | null,
): SessionPlanifiee {
  const preferences = {
    ...demande.preferences,
    cours_exclus: [...demande.preferences.cours_exclus, ...exclus],
    // Un cours voulu cette session-ci n'est pas imposé aux suivantes.
    cours_imposes: etat.sessions.length === 0 ? demande.preferences.cours_imposes : [],
  };
  const libelle = libelleSession(session);
  const prepare = preparerContexte(
    catalogue,
    regles,
    {
      session_cible: session,
      profil: { ...demande.profil, cours_reussis: etat.cours_reussis },
      preferences,
    },
    pertinences,
  );
  if ("message" in prepare)
    return {
      id: session,
      libelle,
      cours: [],
      est_horaire_simule: false,
      raison_vide: prepare.message,
    };
  const est_horaire_simule = prepare.session.est_horaire_simule;
  const [meilleur] = choisirScenariosDistincts(
    calculer(prepare.contexte, preferences).combinaisons,
    1,
  );
  if (!meilleur)
    return {
      id: session,
      libelle,
      cours: [],
      est_horaire_simule,
      raison_vide: RAISON_SANS_HORAIRE,
    };
  const cours = meilleur.options.map((o) => o.cours);
  etat.cours_reussis = [...etat.cours_reussis, ...cours.map((c) => c.id)];
  return {
    id: session,
    libelle,
    cours: cours.map((c): CoursBilan => ({ code: c.code, titre: c.titre, credits: c.credits })),
    est_horaire_simule,
    raison_vide: null,
  };
}

// Plan glouton : chaque session reçoit le meilleur horaire du moteur, avec les cours faits avant elle.
// exclusPremiereSession : cours retirés de la première session seulement (pour mesurer le prix d'un report).
export function planifier(
  catalogue: Catalogue,
  regles: Regle[],
  demande: PlanDemande,
  exclusPremiereSession: string[] = [],
  pertinences: PertinenceInterets | null = null,
): Omit<Plan, "reports"> {
  const etat: Etat = {
    cours_reussis: demande.profil.cours_reussis,
    sessions: [],
    vides_de_suite: 0,
  };
  let fin: Plan["fin_des_cours"] = null;
  for (const session of sessionsFutures(
    demande.session_depart,
    SESSIONS_PLANIFIEES_MAX,
    demande.est_ete_inclus,
  )) {
    if (coursRestants(catalogue, demande, etat.cours_reussis).estFini) break;
    const exclus = etat.sessions.length === 0 ? exclusPremiereSession : [];
    const planifiee = planifierSession(
      catalogue,
      regles,
      demande,
      session,
      etat,
      exclus,
      pertinences,
    );
    etat.sessions.push(planifiee);
    etat.vides_de_suite = planifiee.cours.length === 0 ? etat.vides_de_suite + 1 : 0;
    if (planifiee.cours.length > 0) fin = { id: planifiee.id, libelle: planifiee.libelle };
    if (etat.vides_de_suite >= SESSIONS_VIDES_MAX) break;
  }
  const restant = coursRestants(catalogue, demande, etat.cours_reussis);
  return {
    sessions: etat.sessions,
    // Des crédits sans cours connus : on ne peut pas dire que les cours sont finis.
    fin_des_cours: restant.estFini && restant.sansCoursConnus === 0 ? fin : null,
    credits_activite_restants: restant.activite,
    credits_sans_cours_connus: restant.sansCoursConnus,
    hypotheses: [HYPOTHESE_OFFRE, HYPOTHESE_GLOUTONNE],
  };
}

const rangDe = (plan: Omit<Plan, "reports">) =>
  plan.fin_des_cours ? plan.sessions.findIndex((s) => s.id === plan.fin_des_cours!.id) : null;

// Temps de calcul accepté pour les reports (un plan de plus par cours) : au-delà, on ne les calcule pas.
export const BUDGET_REPORTS_MS = 1500;
export const NOTE_REPORTS_NON_CALCULES =
  "Le prix d'un report n'est pas calculé pour ce programme : il compte trop de cours pour un calcul en direct.";

// Ce que coûte le report de chaque cours de la première session : on refait le plan sans lui, et on compare la fin.
export function planifierAvecReports(
  catalogue: Catalogue,
  regles: Regle[],
  demande: PlanDemande,
  maintenant: () => number = () => performance.now(),
  pertinences: PertinenceInterets | null = null,
): Plan {
  const debut = maintenant();
  const plan = planifier(catalogue, regles, demande, [], pertinences);
  const duree = maintenant() - debut;
  const premiere = plan.sessions[0]?.cours ?? [];
  if (duree * premiere.length > BUDGET_REPORTS_MS)
    return { ...plan, reports: [], hypotheses: [...plan.hypotheses, NOTE_REPORTS_NON_CALCULES] };
  const finDeReference = rangDe(plan);
  const idParCode = new Map(catalogue.cours.map((c) => [c.code, c.id]));
  const reports: ReportCours[] = premiere.map((c) => {
    const id = idParCode.get(c.code);
    const sansLui = id ? planifier(catalogue, regles, demande, [id], pertinences) : null;
    const fin = sansLui ? rangDe(sansLui) : null;
    return {
      code: c.code,
      titre: c.titre,
      sessions_de_plus: fin === null || finDeReference === null ? null : fin - finDeReference,
    };
  });
  return { ...plan, reports };
}
