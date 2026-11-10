import type { ProgrammeOfficiel } from "@/domain/programmes";
import type {
  RemplissageCours,
  RemplissageEcole,
  RemplissageProgramme,
  RemplissageSession,
  SignalRemplissage,
} from "@/domain/remplissage";
import { codeDeBase } from "@/data/codes-cours";

type Groupe = ProgrammeOfficiel["groupes"][number];

const NATURE_OBLIGATOIRE = "obligatoire_programme";
const STATUT_LISTE_ATTENTE = "liste_attente";
// Sous 5 places, un groupe individuel ; au-delà de 200, une capacité sans plafond réel (999).
const CAPACITE_MIN = 5;
const CAPACITE_MAX = 200;
export const SEUIL_PLEIN = 0.95;
export const SEUIL_SOUS_UTILISE = 0.5;
const ORDRE_SIGNAL: Record<SignalRemplissage, number> = {
  sature: 0,
  sous_utilise: 1,
  equilibre: 2,
  non_mesure: 3,
};

// Un groupe en liste d'attente publie les places de sa liste, pas celles de la classe : il est complet,
// son effectif n'est pas mesurable.
const estComplet = (groupe: Groupe) => groupe.statut === STATUT_LISTE_ATTENTE;
const estMesurable = (groupe: Groupe) =>
  !estComplet(groupe) &&
  groupe.places !== null &&
  groupe.places.capacite >= CAPACITE_MIN &&
  groupe.places.capacite <= CAPACITE_MAX;
const inscritsDe = (groupe: Groupe) => groupe.places!.capacite - groupe.places!.restantes;

function signalDe(
  groupes: Groupe[],
  inscrits: number | null,
  places: number | null,
): SignalRemplissage {
  const mesurables = groupes.filter(estMesurable);
  const estToutPlein = groupes.every(
    (g) => estComplet(g) || (estMesurable(g) && inscritsDe(g) / g.places!.capacite >= SEUIL_PLEIN),
  );
  if (estToutPlein) return "sature";
  if (inscrits === null || places === null || mesurables.length === 0) return "non_mesure";
  return inscrits / places < SEUIL_SOUS_UTILISE ? "sous_utilise" : "equilibre";
}

// Inscriptions réelles de chaque cours du programme pour une session. Un cours et sa version anglaise
// forment une ligne : la direction planifie le cours, pas la variante.
export function remplissageDuProgramme(
  programme: ProgrammeOfficiel,
  sessionId: string,
): RemplissageSession {
  const obligatoires = new Set(
    programme.parcours.flatMap((p) =>
      p.blocs
        .filter((b) => b.nature === NATURE_OBLIGATOIRE)
        .flatMap((b) => b.codes.map(codeDeBase)),
    ),
  );
  const titres = new Map(programme.cours.map((c) => [c.code, c.titre]));
  const parCours = new Map<string, Groupe[]>();
  for (const groupe of programme.groupes) {
    if (groupe.session_id !== sessionId) continue;
    const code = codeDeBase(groupe.cours_id.replace(/^C_/, ""));
    parCours.set(code, [...(parCours.get(code) ?? []), groupe]);
  }
  const cours: RemplissageCours[] = [...parCours].map(([code, groupes]) => {
    const mesurables = groupes.filter(estMesurable);
    const inscrits = mesurables.length ? mesurables.reduce((s, g) => s + inscritsDe(g), 0) : null;
    const places = mesurables.length
      ? mesurables.reduce((s, g) => s + g.places!.capacite, 0)
      : null;
    return {
      code,
      titre: titres.get(code) ?? null,
      est_obligatoire: obligatoires.has(code),
      groupes: groupes.length,
      groupes_complets: groupes.filter(estComplet).length,
      inscrits,
      places,
      signal: signalDe(groupes, inscrits, places),
    };
  });
  cours.sort(
    (a, b) =>
      ORDRE_SIGNAL[a.signal] - ORDRE_SIGNAL[b.signal] ||
      Number(b.est_obligatoire) - Number(a.est_obligatoire) ||
      a.code.localeCompare(b.code),
  );
  return {
    session_id: sessionId,
    releve_le: programme.extrait_le,
    cours,
    groupes: cours.reduce((s, c) => s + c.groupes, 0),
    groupes_complets: cours.reduce((s, c) => s + c.groupes_complets, 0),
    inscrits: cours.reduce((s, c) => s + (c.inscrits ?? 0), 0),
    places: cours.reduce((s, c) => s + (c.places ?? 0), 0),
  };
}

function ligneDuProgramme(programme: ProgrammeOfficiel, sessionId: string): RemplissageProgramme {
  const r = remplissageDuProgramme(programme, sessionId);
  const complets = r.cours.filter((c) => c.signal === "sature");
  return {
    id: programme.id,
    titre: programme.titre,
    type: programme.type,
    cours: r.cours.length,
    cours_complets: complets.length,
    obligatoires_complets: complets.filter((c) => c.est_obligatoire).length,
    cours_sous_moitie: r.cours.filter((c) => c.signal === "sous_utilise").length,
    inscrits: r.inscrits,
    places: r.places,
  };
}

// Toute l'école : une ligne par programme qui a des groupes cette session, les plus saturés d'abord, et des totaux
// où chaque groupe compte une fois.
export function remplissageDeLEcole(
  programmes: ProgrammeOfficiel[],
  sessionId: string,
): RemplissageEcole {
  const groupes = new Map<string, Groupe>();
  for (const programme of programmes)
    for (const groupe of programme.groupes)
      if (groupe.session_id === sessionId) groupes.set(groupe.id, groupe);
  const tous = [...groupes.values()];
  const mesurables = tous.filter(estMesurable);
  return {
    session_id: sessionId,
    releve_le: programmes[0]?.extrait_le ?? null,
    programmes: programmes
      .map((p) => ligneDuProgramme(p, sessionId))
      .filter((p) => p.cours > 0)
      .sort(
        (a, b) =>
          b.obligatoires_complets - a.obligatoires_complets ||
          b.cours_complets - a.cours_complets ||
          a.titre.localeCompare(b.titre),
      ),
    groupes: tous.length,
    groupes_complets: tous.filter(estComplet).length,
    groupes_mesures: mesurables.length,
    groupes_sous_moitie: mesurables.filter(
      (g) => inscritsDe(g) / g.places!.capacite < SEUIL_SOUS_UTILISE,
    ).length,
    inscrits: mesurables.reduce((s, g) => s + inscritsDe(g), 0),
    places: mesurables.reduce((s, g) => s + g.places!.capacite, 0),
  };
}
