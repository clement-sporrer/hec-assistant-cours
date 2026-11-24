import type { SaisonEntree } from "@/domain/etudiant/profil";

// Lit dans le texte d'un relevé ce qui évite des questions à l'étudiant : son programme et son année d'admission.
// Rien n'est deviné : un programme à égalité avec un autre n'est pas choisi, il est proposé.

export interface ProgrammeCandidat {
  id: string;
  titre: string;
  // Famille du programme (« maitrise », « dess », « microprogramme_2e_cycle ») ; null si la page ne la donne pas.
  type: string | null;
  // Numéros des cours du programme, tous parcours réunis.
  codes: string[];
}

interface DossierReconnu {
  // null : aucun programme ne se détache ; l'étudiant choisit, parmi les candidats s'il y en a.
  programme: string | null;
  candidats: string[];
  annee_admission: number | null;
  saison_entree: SaisonEntree | null;
}

const CODE_COURS = /(?<![\dA-Za-z])(\d{5})A?(?![\dA-Za-z])/g;
const TRIMESTRE = /(automne|hiver|[ée]t[ée])\s+(20\d{2})/gi;
// Le relevé de HEC nomme le programme sous chaque trimestre : « Programme : M.Sc. Intelligence d'affaires ».
const LIGNE_PROGRAMME = /Programme\s*:\s*([^\n]+)/gi;
// Le sigle du diplôme, tel que HEC l'écrit sur un relevé, et la famille de programmes qu'il désigne.
const SIGLES_DIPLOME: readonly [RegExp, string][] = [
  [/\bm\.?\s?sc\b\.?|\bma[iî]trise\b|\bll\.?\s?m\b\.?/i, "maitrise"],
  [/\bd\.?\s?e\.?\s?s\.?\s?s\b\.?/i, "dess"],
  [/\bmicroprogramme\b|\bmicroprog\b\.?/i, "microprogramme"],
  [/\bcertificat\b|\bcert\b\.?/i, "certificat"],
  [/\bb\.?\s?a\.?\s?a\b\.?|\bbaccalaur[ée]at\b/i, "baccalaureat"],
  [/\bmba\b/i, "mba"],
  [/\bph\.?\s?d\b\.?|\bdoctorat\b/i, "doctorat"],
];
const CANDIDATS_MAX = 4;
// Mots trop courts pour distinguer un programme (« en », « des », « M. Sc. »).
const LONGUEUR_MOT_MIN = 4;
// Rang d'une saison dans l'année civile : l'hiver ouvre l'année, l'automne la ferme.
const RANG_SAISON: Record<string, number> = { hiver: 0, ete: 1, automne: 2 };

const sansAccents = (texte: string) => texte.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const motsDe = (texte: string): Set<string> =>
  new Set(
    sansAccents(texte)
      .split(/[^a-z0-9]+/)
      .filter((mot) => mot.length >= LONGUEUR_MOT_MIN),
  );

interface Trimestre {
  saison: string;
  annee: number;
}

// Le programme en cours selon le relevé (le dernier nommé) et les trimestres passés dans ce programme.
// null quand le relevé ne nomme aucun programme.
function programmeEnCours(texte: string): { libelle: string; trimestres: Trimestre[] } | null {
  const reperes = [
    ...[...texte.matchAll(TRIMESTRE)].map((m) => ({
      position: m.index,
      trimestre: { saison: sansAccents(m[1]!), annee: Number(m[2]) },
    })),
    ...[...texte.matchAll(LIGNE_PROGRAMME)].map((m) => ({
      position: m.index,
      libelle: m[1]!.trim(),
    })),
  ].sort((a, b) => a.position - b.position);
  const parProgramme = new Map<string, Trimestre[]>();
  let dernier: string | null = null;
  let trimestreCourant: Trimestre | null = null;
  for (const repere of reperes) {
    if ("trimestre" in repere) {
      trimestreCourant = repere.trimestre;
      continue;
    }
    dernier = sansAccents(repere.libelle);
    const trimestres = parProgramme.get(dernier) ?? [];
    if (trimestreCourant) trimestres.push(trimestreCourant);
    parProgramme.set(dernier, trimestres);
  }
  return dernier === null ? null : { libelle: dernier, trimestres: parProgramme.get(dernier)! };
}

// Le premier trimestre passé dans le programme en cours est celui de l'admission ; sans programme nommé,
// le premier trimestre du relevé.
export function admissionDuReleve(
  texte: string,
): Pick<DossierReconnu, "annee_admission" | "saison_entree"> {
  const duProgramme = programmeEnCours(texte)?.trimestres ?? [];
  const tous = [...texte.matchAll(TRIMESTRE)].map(([, saison, annee]) => ({
    saison: sansAccents(saison!),
    annee: Number(annee),
  }));
  const trimestres = (duProgramme.length > 0 ? duProgramme : tous).sort(
    (a, b) => a.annee - b.annee || RANG_SAISON[a.saison]! - RANG_SAISON[b.saison]!,
  );
  const premier = trimestres[0];
  if (!premier) return { annee_admission: null, saison_entree: null };
  const saison_entree =
    premier.saison === "automne" ? "automne" : premier.saison === "hiver" ? "hiver" : null;
  return { annee_admission: premier.annee, saison_entree };
}

// Le programme que le relevé nomme : son sigle donne la famille (« M.Sc. » : une maîtrise), le reste du libellé
// la spécialisation. null si le libellé ne désigne pas un seul programme publié.
function programmeNomme(libelle: string, programmes: ProgrammeCandidat[]): string | null {
  const sigle = SIGLES_DIPLOME.find(([motif]) => motif.test(libelle));
  if (!sigle) return null;
  const [motif, famille] = sigle;
  const mots = [...motsDe(libelle.replace(motif, " "))];
  const classes = programmes
    .filter((p) => p.type?.startsWith(famille))
    .map((p) => ({ id: p.id, mots: mots.filter((mot) => motsDe(p.titre).has(mot)).length }))
    .filter((p) => p.mots === mots.length)
    .sort((a, b) => a.id.localeCompare(b.id));
  return classes.length === 1 ? classes[0]!.id : null;
}

// Le programme écrit sur le relevé quand il y est ; sinon celui dont le relevé contient le plus de cours et,
// à égalité, celui dont le titre y figure le mieux.
export function programmeDuReleve(
  texte: string,
  programmes: ProgrammeCandidat[],
): Pick<DossierReconnu, "programme" | "candidats"> {
  const enCours = programmeEnCours(texte);
  const nomme = enCours ? programmeNomme(enCours.libelle, programmes) : null;
  if (nomme) return { programme: nomme, candidats: [nomme] };
  const codesDuReleve = new Set([...texte.matchAll(CODE_COURS)].map(([, code]) => code!));
  const motsDuReleve = motsDe(texte);
  const classes = programmes
    .map((p) => ({
      id: p.id,
      cours: new Set(p.codes.map((c) => c.replace(/A$/, "")).filter((c) => codesDuReleve.has(c)))
        .size,
      mots: [...motsDe(p.titre)].filter((mot) => motsDuReleve.has(mot)).length,
    }))
    .filter((p) => p.cours > 0)
    .sort((a, b) => b.cours - a.cours || b.mots - a.mots || a.id.localeCompare(b.id));
  const [premier, second] = classes;
  if (!premier) return { programme: null, candidats: [] };
  const estSeulEnTete = !second || premier.cours > second.cours || premier.mots > second.mots;
  return {
    programme: estSeulEnTete ? premier.id : null,
    candidats: classes.slice(0, CANDIDATS_MAX).map((p) => p.id),
  };
}

export const reconnaitreDossier = (
  texte: string,
  programmes: ProgrammeCandidat[],
): DossierReconnu => ({ ...programmeDuReleve(texte, programmes), ...admissionDuReleve(texte) });
