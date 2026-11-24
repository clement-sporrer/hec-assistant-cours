import type {
  Compte,
  ProfilCree,
  ScenarioGarde,
  StatistiquesRecherches,
  TraceRecherche,
} from "@/domain/direction/statistiques";
import { estDureePremierHoraireValide } from "@/domain/direction/statistiques";
import { libelleProgramme } from "@/data/programmes";
import { libelleSession } from "@/data/sessions";

// Lignes gardées par classement : la direction lit les premiers, pas une liste de 40 cours.
const LIGNES_PAR_CLASSEMENT = 10;

export function classer(valeurs: string[], limite = LIGNES_PAR_CLASSEMENT): Compte[] {
  const comptes = new Map<string, number>();
  for (const v of valeurs) comptes.set(v, (comptes.get(v) ?? 0) + 1);
  return [...comptes]
    .map(([libelle, nombre]) => ({ libelle, nombre }))
    .sort((a, b) => b.nombre - a.nombre || a.libelle.localeCompare(b.libelle))
    .slice(0, limite);
}

// « 60105 Analyse… » plutôt qu'un code seul, quand le titre est connu.
export const nommerCours = (titres: Map<string, string>) => (code: string) =>
  titres.has(code) ? `${code} ${titres.get(code)}` : code;

export const aEviteUnPrealable = (t: TraceRecherche) => t.cours_retenus_par_regles.length > 0;

// Un horaire a été trouvé, mais avec moins de cours que demandé.
export const estIncomplete = (t: TraceRecherche) =>
  t.statut === "scenarios_disponibles" && t.nombre_cours_obtenus < t.nombre_cours_demandes;

// Médiane d'une liste de secondes ; null si vide. Moyenne des deux valeurs du milieu sur un compte pair,
// arrondie par formaterDuree à l'affichage plutôt qu'ici.
function mediane(valeurs: number[]): number | null {
  if (valeurs.length === 0) return null;
  const triees = [...valeurs].sort((a, b) => a - b);
  const milieu = Math.floor(triees.length / 2);
  return triees.length % 2 === 1 ? triees[milieu]! : (triees[milieu - 1]! + triees[milieu]!) / 2;
}

// Durées valides de la période : jamais corrigées, les mesures hors bornes sont simplement écartées, même si
// elles ne devraient plus apparaître une fois la contrainte de la base en place.
const dureesPremierHoraire = (traces: TraceRecherche[]): number[] =>
  traces
    .map((t) => t.duree_premier_horaire_s)
    .filter((d): d is number => d !== null && estDureePremierHoraireValide(d));

// Statistiques du tableau de bord à partir des traces de la période.
// titres : code -> titre du cours, pour que la direction lise « 60105 Analyse… » plutôt qu'un code seul.
export function agregerTraces(
  traces: TraceRecherche[],
  jours: number,
  titres: Map<string, string> = new Map(),
  // id -> titre officiel, pour nommer les programmes hors intelligence d'affaires.
  programmes: Map<string, string> = new Map(),
  gardes: ScenarioGarde[] = [],
  // null quand le compte des profils n'a pas pu être lu.
  profils: ProfilCree[] | null = [],
): StatistiquesRecherches {
  const nommer = nommerCours(titres);
  const durees = dureesPremierHoraire(traces);
  return {
    jours,
    total: traces.length,
    sans_solution: traces.filter((t) => t.statut === "aucune_solution").length,
    incompletes: traces.filter(estIncomplete).length,
    scenarios_gardes: gardes.length,
    profils_crees: profils?.length ?? null,
    prealables_evites: traces.filter(aEviteUnPrealable).length,
    duree_premier_horaire_mediane_s: mediane(durees),
    duree_premier_horaire_mesures: durees.length,
    par_programme: classer(
      traces.map((t) => libelleProgramme(t.programme, programmes.get(t.programme))),
    ),
    par_session: classer(traces.map((t) => libelleSession(t.session_cible))),
    cours_proposes: classer(traces.flatMap((t) => t.cours_proposes.map(nommer))),
    cours_retenus_par_regles: classer(
      traces.flatMap((t) => t.cours_retenus_par_regles.map(nommer)),
    ),
    causes_decisives: classer(traces.flatMap((t) => t.causes_decisives)),
  };
}
