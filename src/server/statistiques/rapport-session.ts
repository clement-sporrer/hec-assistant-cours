import type { HorairesHec } from "@/domain/horaires";
import type {
  DemandeCours,
  RapportSession,
  ScenarioGarde,
  TraceRecherche,
} from "@/domain/direction/statistiques";
import { codeDeBase } from "@/data/codes-cours";
import {
  aEviteUnPrealable,
  classer,
  estIncomplete,
  nommerCours,
} from "@/server/statistiques/agreger";

export interface PlacesCours {
  places: number | null;
  groupes: number;
  // Groupes en liste d'attente : complets, leur capacité n'est plus publiée.
  groupes_complets: number;
}

const STATUT_LISTE_ATTENTE = "liste_attente";

// Places publiées par cours pour une session. Un cours et sa version anglaise partagent leurs places :
// la direction planifie le cours, pas la variante. Un groupe en liste d'attente publie les places de sa liste,
// pas celles de la classe : il compte comme groupe complet, sans ajouter de places.
export function placesParCours(
  groupes: HorairesHec["groupes"],
  sessionId: string,
  codeParId: Map<string, string>,
): Map<string, PlacesCours> {
  const resultat = new Map<string, PlacesCours>();
  for (const groupe of groupes) {
    const code = codeParId.get(groupe.cours_id);
    if (groupe.session_id !== sessionId || code === undefined) continue;
    const base = codeDeBase(code);
    const actuel = resultat.get(base) ?? { places: null, groupes: 0, groupes_complets: 0 };
    const estComplet = groupe.statut === STATUT_LISTE_ATTENTE;
    const capacite = estComplet ? undefined : groupe.places?.capacite;
    resultat.set(base, {
      places: capacite === undefined ? actuel.places : (actuel.places ?? 0) + capacite,
      groupes: actuel.groupes + 1,
      groupes_complets: actuel.groupes_complets + (estComplet ? 1 : 0),
    });
  }
  return resultat;
}

function demandeParCours(
  traces: TraceRecherche[],
  places: Map<string, PlacesCours>,
  titres: Map<string, string>,
): DemandeCours[] {
  const recherches = new Map<string, number>();
  for (const trace of traces)
    for (const code of new Set(trace.cours_proposes.map(codeDeBase)))
      recherches.set(code, (recherches.get(code) ?? 0) + 1);
  return [...recherches]
    .map(([code, nombre]) => ({
      code,
      titre: titres.get(code) ?? null,
      recherches: nombre,
      places: places.get(code)?.places ?? null,
      groupes: places.get(code)?.groupes ?? 0,
      groupes_complets: places.get(code)?.groupes_complets ?? 0,
    }))
    .sort((a, b) => b.recherches - a.recherches || a.code.localeCompare(b.code));
}

// Rapport de la session pour une direction : les traces des 12 derniers mois qui visent la session et viennent
// de ses programmes. programmes null : toutes les traces de la session.
export function construireRapportSession(
  traces: TraceRecherche[],
  sessionId: string,
  places: Map<string, PlacesCours>,
  titres: Map<string, string>,
  placesReleveesLe: string | null,
  maintenant: Date,
  gardes: ScenarioGarde[] = [],
  programmes: readonly string[] | null = null,
): RapportSession {
  const estDuProgramme = (programme: string) =>
    programmes === null || programmes.includes(programme);
  const visees = traces.filter((t) => t.session_cible === sessionId && estDuProgramme(t.programme));
  const dates = visees.map((t) => t.survenue_le).sort();
  const nommer = nommerCours(titres);
  return {
    session_id: sessionId,
    genere_le: maintenant.toISOString(),
    premiere_recherche: dates[0] ?? null,
    derniere_recherche: dates.at(-1) ?? null,
    total: visees.length,
    sans_solution: visees.filter((t) => t.statut === "aucune_solution").length,
    incompletes: visees.filter(estIncomplete).length,
    scenarios_gardes: gardes.filter(
      (g) => g.session_cible === sessionId && estDuProgramme(g.programme),
    ).length,
    prealables_evites: visees.filter(aEviteUnPrealable).length,
    demande: demandeParCours(visees, places, titres),
    cours_retenus_par_regles: classer(
      visees.flatMap((t) => t.cours_retenus_par_regles.map(nommer)),
    ),
    causes_decisives: classer(visees.flatMap((t) => t.causes_decisives)),
    places_relevees_le: placesReleveesLe,
  };
}
