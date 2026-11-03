import { SEPARATEUR_CATEGORIE, type Catalogue, type Cours } from "@/domain/catalogue";
import type { ParcoursOfficiel, ProgrammeOfficiel } from "@/domain/programmes";
import { SAISON_PAR_LETTRE, libelleSession } from "@/data/sessions";

const NATURE_ACTIVITE = "activite";
const PREFIXE_ID = "C_";

// Une collecte de l'automne décrit l'année universitaire qui commence (2 nov. 2026 -> 2026-2027).
const anneeUniversitaire = (date: string) => {
  const annee = Number(date.slice(0, 4));
  return `${annee}-${annee + 1}`;
};

export const idCours = (code: string) => `${PREFIXE_ID}${code}`;

// Parcours choisi, ou le seul que le programme publie.
export function trouverParcours(
  programme: ProgrammeOfficiel,
  nom: string | null,
): ParcoursOfficiel | null {
  if (programme.parcours.length === 1) return programme.parcours[0]!;
  return programme.parcours.find((p) => p.nom === nom) ?? null;
}

function sessionsDuProgramme(programme: ProgrammeOfficiel): Catalogue["sessions"] {
  return programme.sessions.flatMap((s) => {
    const saison = SAISON_PAR_LETTRE[s.id.charAt(0)];
    return saison
      ? [{ id: s.id, annee: Number(s.id.slice(1)), saison, libelle: libelleSession(s.id) }]
      : [];
  });
}

// Le programme vu depuis un parcours : seulement ses blocs et leurs cours, dans la forme que lit le moteur.
// Les activités (mémoire, stage) restent dans les blocs pour la progression, jamais planifiées comme des cours.
export function catalogueDuParcours(
  programme: ProgrammeOfficiel,
  parcours: ParcoursOfficiel,
): Catalogue {
  const fiches = new Map(programme.cours.map((c) => [c.code, c]));
  const variantes = new Map(programme.equivalences.map(([fr, en]) => [fr, en]));
  const cours: Cours[] = [];
  for (const bloc of parcours.blocs) {
    const categorie = `${bloc.nature}${SEPARATEUR_CATEGORIE}${bloc.id}`;
    for (const code of bloc.codes.flatMap((c) => [c, variantes.get(c)])) {
      const fiche = code ? fiches.get(code) : undefined;
      // Une version anglaise listée aussi sous son propre code n'entre qu'une fois.
      if (!fiche || cours.some((c) => c.code === fiche.code)) continue;
      cours.push({
        id: idCours(fiche.code),
        code: fiche.code,
        titre: fiche.titre ?? fiche.code,
        type: bloc.nature === NATURE_ACTIVITE ? "activite_recherche" : "cours",
        credits: fiche.credits,
        langue: fiche.langue,
        categorie,
        cheminement: null,
        domaine: null,
        exclu_des_cohortes_des: null,
        note: null,
      });
    }
  }
  const ids = new Set(cours.map((c) => c.id));
  return {
    genere_le: programme.extrait_le,
    source: programme.source,
    version_programme: {
      id: programme.id,
      annee_reference: anneeUniversitaire(programme.extrait_le),
    },
    credits_programme: programme.credits_total,
    sessions: sessionsDuProgramme(programme),
    cours,
    equivalences: programme.equivalences
      .map(([fr, en]): [string, string] => [idCours(fr), idCours(en)])
      .filter(([fr, en]) => ids.has(fr) && ids.has(en)),
    groupes: programme.groupes
      .filter((g) => ids.has(g.cours_id))
      .map(({ id, cours_id, session_id, numero, est_provisoire, seances, lieu, places }) => ({
        id,
        cours_id,
        session_id,
        numero,
        est_provisoire,
        seances,
        lieu: lieu ?? null,
        places,
      })),
    blocs: parcours.blocs.map((b) => ({
      id: b.id,
      categorie: `${b.nature}${SEPARATEUR_CATEGORIE}${b.id}`,
      cheminement: null,
      nom: b.nom,
      credits_min: b.credits_min,
      credits_max: b.credits_max,
    })),
    parcours_types: [],
  };
}

// Tous les parcours réunis, pour la liste des cours à cocher avant que l'étudiant ait choisi le sien.
export function catalogueDuProgrammeEntier(programme: ProgrammeOfficiel): Catalogue {
  const parParcours = programme.parcours.map((p) => catalogueDuParcours(programme, p));
  const premier = parParcours[0]!;
  const cours = new Map(parParcours.flatMap((c) => c.cours).map((c) => [c.id, c]));
  const blocs = new Map(parParcours.flatMap((c) => c.blocs).map((b) => [b.id, b]));
  const groupes = new Map(parParcours.flatMap((c) => c.groupes).map((g) => [g.id, g]));
  const equivalences = new Map(
    parParcours.flatMap((c) => c.equivalences).map((e) => [e.join("|"), e]),
  );
  return {
    ...premier,
    cours: [...cours.values()],
    blocs: [...blocs.values()],
    groupes: [...groupes.values()],
    equivalences: [...equivalences.values()],
  };
}
