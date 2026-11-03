import {
  programmeOfficielSchema,
  resumeProgrammeSchema,
  type ProgrammeOfficiel,
  type ResumeProgramme,
} from "@/domain/programmes";

// Un fichier par programme (scripts/construire_programmes.py), chargé à la demande : une recherche ne lit que
// le programme de l'étudiant. L'index, petit, est lu d'office pour la liste de choix.
const fichiers = import.meta.glob<unknown>("/data/clean/programmes/*.json", { import: "default" });
const index = import.meta.glob<unknown>("/data/clean/programmes/index.json", {
  eager: true,
  import: "default",
});
const CHEMIN_INDEX = "/data/clean/programmes/index.json";
const cheminDe = (id: string) => `/data/clean/programmes/${id}.json`;

export class ErreurProgramme extends Error {}

let resumes: ResumeProgramme[] | null = null;
const cache = new Map<string, ProgrammeOfficiel>();

// Liste des programmes publiés ; vide si les données officielles n'ont pas été générées.
export function listerProgrammesOfficiels(): ResumeProgramme[] {
  if (resumes) return resumes;
  const brut = index[CHEMIN_INDEX];
  if (brut === undefined) return (resumes = []);
  const valide = resumeProgrammeSchema.array().safeParse(brut);
  if (!valide.success)
    throw new ErreurProgramme(
      `Liste des programmes invalide : ${valide.error.issues[0]?.message ?? "format inattendu"}`,
    );
  return (resumes = valide.data);
}

export async function chargerProgrammeOfficiel(id: string): Promise<ProgrammeOfficiel> {
  const enCache = cache.get(id);
  if (enCache) return enCache;
  const lire = fichiers[cheminDe(id)];
  if (!lire || !listerProgrammesOfficiels().some((p) => p.id === id))
    throw new ErreurProgramme(`Programme inconnu : ${id}.`);
  const valide = programmeOfficielSchema.safeParse(await lire());
  if (!valide.success)
    throw new ErreurProgramme(
      `Programme ${id} illisible : ${valide.error.issues[0]?.message ?? "format inattendu"}`,
    );
  cache.set(id, valide.data);
  return valide.data;
}
