import { z } from "zod";
import {
  programmeOfficielSchema,
  resumeProgrammeSchema,
  type ProgrammeOfficiel,
  type ResumeProgramme,
} from "@/domain/programmes";
import { VERSION_COURANTE, versionDeLAnnee } from "@/data/programmes";

// Un fichier par programme (scripts/collecte/construire_programmes.py), chargé à la demande : une recherche ne lit que
// le programme de l'étudiant. La version courante est dans data/clean/programmes, une version passée dans
// data/clean/programmes-<année> (lue dans l'archive de hec.ca). Les index, petits, sont lus d'office.
const fichiers = import.meta.glob<unknown>("/data/clean/programmes*/*.json", { import: "default" });
const index = import.meta.glob<unknown>("/data/clean/programmes*/index.json", {
  eager: true,
  import: "default",
});
const dossierDe = (version: string) =>
  version === VERSION_COURANTE ? "/data/clean/programmes" : `/data/clean/programmes-${version}`;
const cheminDe = (id: string, version: string) => `${dossierDe(version)}/${id}.json`;

export class ErreurProgramme extends Error {}

const resumes = new Map<string, ResumeProgramme[]>();
const cache = new Map<string, ProgrammeOfficiel>();

// Programmes d'une version ; vide si cette version n'a pas été générée.
export function listerProgrammesDeLaVersion(version: string): ResumeProgramme[] {
  const enCache = resumes.get(version);
  if (enCache) return enCache;
  const brut = index[`${dossierDe(version)}/index.json`];
  if (brut === undefined) return [];
  const valide = resumeProgrammeSchema.array().safeParse(brut);
  if (!valide.success)
    throw new ErreurProgramme(
      `Liste des programmes ${version} invalide : ${valide.error.issues[0]?.message ?? "format inattendu"}`,
    );
  resumes.set(version, valide.data);
  return valide.data;
}

// Liste des programmes publiés aujourd'hui ; vide si les données officielles n'ont pas été générées.
export const listerProgrammesOfficiels = (): ResumeProgramme[] =>
  listerProgrammesDeLaVersion(VERSION_COURANTE);

// La version de l'année d'admission quand elle est connue pour ce programme, sinon la version courante
// (l'étudiant en est alors averti).
export function versionPourAdmission(id: string, anneeAdmission: number | null): string {
  if (anneeAdmission === null) return VERSION_COURANTE;
  const version = versionDeLAnnee(anneeAdmission);
  return listerProgrammesDeLaVersion(version).some((p) => p.id === id) ? version : VERSION_COURANTE;
}

export async function chargerProgrammeOfficiel(
  id: string,
  version: string = VERSION_COURANTE,
): Promise<ProgrammeOfficiel> {
  const cle = `${version}/${id}`;
  const enCache = cache.get(cle);
  if (enCache) return enCache;
  const lire = fichiers[cheminDe(id, version)];
  if (!lire || !listerProgrammesDeLaVersion(version).some((p) => p.id === id))
    throw new ErreurProgramme(`Programme inconnu : ${id} (version ${version}).`);
  const valide = programmeOfficielSchema.safeParse(await lire());
  if (!valide.success)
    throw new ErreurProgramme(
      `Programme ${id} illisible : ${valide.error.issues[0]?.message ?? "format inattendu"}`,
    );
  cache.set(cle, valide.data);
  return valide.data;
}

// Seuls le titre et les numéros de cours sont lus : assez pour reconnaître un programme dans un relevé,
// sans valider les 153 fichiers en entier.
const coursDuProgrammeSchema = z.object({
  id: z.string(),
  titre: z.string(),
  cours: z.array(z.object({ code: z.string() })),
});
interface CoursDuProgramme {
  id: string;
  titre: string;
  type: string | null;
  codes: string[];
}
let coursParProgramme: Promise<CoursDuProgramme[]> | null = null;

export function listerCoursParProgramme(): Promise<CoursDuProgramme[]> {
  coursParProgramme ??= Promise.all(
    listerProgrammesOfficiels().map(async ({ id, type }) => {
      const lire = fichiers[cheminDe(id, VERSION_COURANTE)];
      const valide = coursDuProgrammeSchema.safeParse(lire ? await lire() : undefined);
      if (!valide.success) throw new ErreurProgramme(`Programme ${id} illisible.`);
      return { id, titre: valide.data.titre, type, codes: valide.data.cours.map((c) => c.code) };
    }),
  ).catch((erreur: unknown) => {
    coursParProgramme = null;
    throw erreur;
  });
  return coursParProgramme;
}

// Tous les programmes publiés, validés : la vue de l'école les lit ensemble. Chacun reste en cache ensuite.
export const chargerTousLesProgrammes = (): Promise<ProgrammeOfficiel[]> =>
  Promise.all(listerProgrammesOfficiels().map(({ id }) => chargerProgrammeOfficiel(id)));
