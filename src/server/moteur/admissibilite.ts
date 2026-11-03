import { natureCategorie, type Catalogue, type Cours } from "@/domain/catalogue";
import type { Profil } from "@/domain/profil";

// Seules ces catégories se planifient comme des cours ; les activités de recherche en sont exclues,
// la préparation seulement si l'admission l'exige.
const CATEGORIE_PREPARATION = "preparation";
export const CATEGORIES_PLANIFIABLES = [
  "obligatoire_specialisation",
  "obligatoire_programme",
  "option_specialisation",
  "avance",
  "au_choix",
  // Blocs à option du microprogramme (un cours chacun).
  "option_bloc_1",
  "option_bloc_2",
] as const;

// Ce que l'étudiant appelle « cours obligatoires » quand il en fixe le nombre.
export const CATEGORIES_OBLIGATOIRES: readonly string[] = [
  "obligatoire_specialisation",
  "obligatoire_programme",
];

// Une catégorie de bloc officiel (« obligatoire_programme:tronc-commun ») se lit par sa nature.
export const estObligatoire = (categorie: string) =>
  CATEGORIES_OBLIGATOIRES.includes(natureCategorie(categorie));
export const estPlanifiable = (categorie: string) =>
  (CATEGORIES_PLANIFIABLES as readonly string[]).includes(natureCategorie(categorie));

// Crédits individuels absents de la BD (point qualité Q008) : hypothèse explicite, utilisée seulement pour les plafonds de blocs.
export const CREDITS_PAR_COURS_PRESUMES = 3;

// Où en est l'étudiant face au total de crédits du programme : au-delà, un cours ne compte plus.
export interface CreditsProgramme {
  total: number;
  faits: number;
  // Crédits des activités exigées pas encore faites (mémoire, projet supervisé, stage) : gardés pour elles.
  reserves: number;
  // Crédits de cours encore permis ; 0 = programme complet côté cours.
  restants: number;
}

export interface Admissibilite {
  admissibles: Cours[];
  // Nombre maximal de cours encore permis par catégorie (absent = pas de plafond connu).
  plafonds: Map<string, number>;
  // null quand le programme ne publie pas son total.
  creditsProgramme: CreditsProgramme | null;
  cleEquivalence: (coursId: string) => string;
  clesReussies: Set<string>;
  estHypotheseCreditsUtilisee: boolean;
}

// Les variantes linguistiques d'un même cours partagent une clé : on ne peut pas suivre les deux.
export function construireClesEquivalence(catalogue: Catalogue): (coursId: string) => string {
  const parent = new Map<string, string>();
  const racine = (id: string): string => {
    const p = parent.get(id);
    if (!p || p === id) return id;
    const r = racine(p);
    parent.set(id, r);
    return r;
  };
  for (const [a, b] of catalogue.equivalences) {
    const [ra, rb] = [racine(a), racine(b)];
    if (ra !== rb) parent.set(rb, ra);
  }
  return racine;
}

function creditsDe(cours: Cours): { credits: number; estPresume: boolean } {
  return cours.credits === null
    ? { credits: CREDITS_PAR_COURS_PRESUMES, estPresume: true }
    : { credits: cours.credits, estPresume: false };
}

// Un cours de préparation exigé à l'admission s'ajoute au programme : il ne compte pas dans son total.
export const estHorsTotal = (cours: Cours) =>
  natureCategorie(cours.categorie) === CATEGORIE_PREPARATION;

export const creditsDuCours = (cours: Cours) => creditsDe(cours).credits;

function calculerCreditsProgramme(
  catalogue: Catalogue,
  profil: Profil,
  reussis: Cours[],
): { credits: CreditsProgramme | null; estPresume: boolean } {
  const total = catalogue.credits_programme ?? null;
  if (total === null) return { credits: null, estPresume: false };
  const comptes = reussis.filter((c) => !estHorsTotal(c));
  const faits = comptes.reduce((s, c) => s + creditsDe(c).credits, 0);
  let reserves = 0;
  for (const bloc of catalogue.blocs) {
    const estActivite =
      !estPlanifiable(bloc.categorie) && natureCategorie(bloc.categorie) !== CATEGORIE_PREPARATION;
    if (!estActivite || bloc.credits_min === null) continue;
    if (bloc.cheminement !== null && bloc.cheminement !== profil.cheminement) continue;
    const dansLeBloc = comptes.filter((c) => c.categorie === bloc.categorie);
    reserves += Math.max(
      0,
      bloc.credits_min - dansLeBloc.reduce((s, c) => s + creditsDe(c).credits, 0),
    );
  }
  return {
    credits: { total, faits, reserves, restants: Math.max(0, total - faits - reserves) },
    estPresume: comptes.some((c) => creditsDe(c).estPresume),
  };
}

// Vrai si le cours entre encore dans les crédits du programme (la préparation exigée y échappe).
export const tientDansLeProgramme = (cours: Cours, credits: CreditsProgramme | null) =>
  credits === null || estHorsTotal(cours) || creditsDe(cours).credits <= credits.restants;

function calculerPlafonds(catalogue: Catalogue, profil: Profil, reussis: Cours[]) {
  const plafonds = new Map<string, number>();
  let estHypotheseCreditsUtilisee = false;
  for (const bloc of catalogue.blocs) {
    if (bloc.credits_max === null) continue;
    if (bloc.cheminement !== null && bloc.cheminement !== profil.cheminement) continue;
    let acquis = 0;
    for (const c of reussis.filter((r) => r.categorie === bloc.categorie)) {
      const { credits, estPresume } = creditsDe(c);
      acquis += credits;
      estHypotheseCreditsUtilisee ||= estPresume;
    }
    const restant = Math.max(0, bloc.credits_max - acquis);
    plafonds.set(bloc.categorie, Math.floor(restant / CREDITS_PAR_COURS_PRESUMES));
  }
  return { plafonds, estHypotheseCreditsUtilisee };
}

function estPlanifiablePour(cours: Cours, profil: Profil): boolean {
  if (cours.type !== "cours") return false;
  if (natureCategorie(cours.categorie) === CATEGORIE_PREPARATION)
    return profil.est_preparation_exigee;
  if (!estPlanifiable(cours.categorie)) return false;
  if (cours.cheminement !== null && cours.cheminement !== profil.cheminement) return false;
  // Retraits de cohorte (A2025 et suivantes) : appliqués, car toute session ciblée concerne ces cohortes.
  return cours.exclu_des_cohortes_des === null;
}

export function analyserAdmissibilite(catalogue: Catalogue, profil: Profil): Admissibilite {
  const cleEquivalence = construireClesEquivalence(catalogue);
  const idsReussis = new Set(profil.cours_reussis);
  // Un cours coché dans ses deux langues ne compte qu'une fois.
  const parCle = new Map(
    catalogue.cours.filter((c) => idsReussis.has(c.id)).map((c) => [cleEquivalence(c.id), c]),
  );
  const reussis = [...parCle.values()];
  const clesReussies = new Set(parCle.keys());
  const plafondsBlocs = calculerPlafonds(catalogue, profil, reussis);
  const { credits: creditsProgramme, estPresume } = calculerCreditsProgramme(
    catalogue,
    profil,
    reussis,
  );

  const admissibles = catalogue.cours.filter(
    (c) =>
      estPlanifiablePour(c, profil) &&
      !clesReussies.has(cleEquivalence(c.id)) &&
      (plafondsBlocs.plafonds.get(c.categorie) ?? Infinity) > 0 &&
      tientDansLeProgramme(c, creditsProgramme),
  );
  return {
    admissibles,
    plafonds: plafondsBlocs.plafonds,
    creditsProgramme,
    cleEquivalence,
    clesReussies,
    estHypotheseCreditsUtilisee: plafondsBlocs.estHypotheseCreditsUtilisee || estPresume,
  };
}
