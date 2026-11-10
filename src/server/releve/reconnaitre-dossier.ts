import type { SaisonEntree } from "@/domain/profil";

// Lit dans le texte d'un relevé ce qui évite des questions à l'étudiant : son programme et son année d'admission.
// Rien n'est deviné : un programme à égalité avec un autre n'est pas choisi, il est proposé.

export interface ProgrammeCandidat {
  id: string;
  titre: string;
  // Numéros des cours du programme, tous parcours réunis.
  codes: string[];
}

export interface DossierReconnu {
  // null : aucun programme ne se détache ; l'étudiant choisit, parmi les candidats s'il y en a.
  programme: string | null;
  candidats: string[];
  annee_admission: number | null;
  saison_entree: SaisonEntree | null;
}

const CODE_COURS = /(?<![\dA-Za-z])(\d{5})A?(?![\dA-Za-z])/g;
const TRIMESTRE = /(automne|hiver|[ée]t[ée])\s+(20\d{2})/gi;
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

// Le premier trimestre du relevé est celui de l'admission.
export function admissionDuReleve(
  texte: string,
): Pick<DossierReconnu, "annee_admission" | "saison_entree"> {
  const trimestres = [...texte.matchAll(TRIMESTRE)]
    .map(([, saison, annee]) => ({ saison: sansAccents(saison!), annee: Number(annee) }))
    .sort((a, b) => a.annee - b.annee || RANG_SAISON[a.saison]! - RANG_SAISON[b.saison]!);
  const premier = trimestres[0];
  if (!premier) return { annee_admission: null, saison_entree: null };
  const saison_entree =
    premier.saison === "automne" ? "automne" : premier.saison === "hiver" ? "hiver" : null;
  return { annee_admission: premier.annee, saison_entree };
}

// Le programme dont le relevé contient le plus de cours ; à égalité, celui dont le titre y figure le mieux.
export function programmeDuReleve(
  texte: string,
  programmes: ProgrammeCandidat[],
): Pick<DossierReconnu, "programme" | "candidats"> {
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
