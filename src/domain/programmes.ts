import { z } from "zod";
import { groupeHecSchema, prealableOfficielSchema } from "@/domain/horaires";
import { langueSchema } from "@/domain/catalogue";

// Catalogue d'un programme tiré des pages officielles (data/clean/programmes/, scripts/collecte/construire_programmes.py).
// Un fichier par programme : le moteur ne charge que celui de l'étudiant.

const NATURES_BLOC = [
  "obligatoire_programme",
  "option_specialisation",
  "preparation",
  "activite",
] as const;

// D'où vient la nature d'un bloc : une correction relue, le titre publié, ou une déduction à relire.
const SOURCES_NATURE = ["correction", "titre", "compte", "calcul", "defaut"] as const;
export const SOURCES_A_RELIRE: readonly (typeof SOURCES_NATURE)[number][] = ["calcul", "defaut"];

const blocOfficielSchema = z.object({
  id: z.string(),
  nom: z.string(),
  nature: z.enum(NATURES_BLOC),
  nature_source: z.enum(SOURCES_NATURE),
  credits_min: z.number().nullable(),
  credits_max: z.number().nullable(),
  codes: z.array(z.string()),
});

const parcoursOfficielSchema = z.object({
  // null : programme sans parcours.
  nom: z.string().nullable(),
  blocs: z.array(blocOfficielSchema),
});

// Année universitaire dont le programme décrit la structure (« 2026-2027 »).
const VERSION = z.string().regex(/^\d{4}-\d{4}$/);

export const programmeOfficielSchema = z.object({
  id: z.string(),
  titre: z.string(),
  type: z.string().nullable(),
  version: VERSION,
  url: z.string(),
  // Total publié dans les caractéristiques du programme ; null si la page ne l'annonce pas.
  credits_total: z.number().nullable(),
  source: z.string(),
  extrait_le: z.string(),
  parcours: z.array(parcoursOfficielSchema).min(1),
  cours: z.array(
    z.object({
      code: z.string(),
      titre: z.string().nullable(),
      credits: z.number().nullable(),
      langue: langueSchema,
    }),
  ),
  equivalences: z.array(z.tuple([z.string(), z.string()])),
  sessions: z.array(
    z.object({ id: z.string(), premiere_seance: z.string(), derniere_seance: z.string() }),
  ),
  groupes: z.array(groupeHecSchema),
  prealables: z.array(prealableOfficielSchema),
});

export const resumeProgrammeSchema = z.object({
  id: z.string(),
  titre: z.string(),
  type: z.string().nullable(),
  version: VERSION,
  url: z.string(),
  credits_total: z.number().nullable(),
  parcours: z.array(z.string()),
  nombre_cours: z.number().int(),
  nombre_groupes: z.number().int(),
  // Blocs dont la nature est déduite, à relire par la direction du programme.
  blocs_a_relire: z.number().int(),
});

export type ProgrammeOfficiel = z.infer<typeof programmeOfficielSchema>;
export type ParcoursOfficiel = z.infer<typeof parcoursOfficielSchema>;
export type ResumeProgramme = z.infer<typeof resumeProgrammeSchema>;

// Programme proposé au choix de l'étudiant : les trois programmes IA gardent leur identifiant court.
export interface ChoixProgramme {
  id: string;
  titre: string;
  type: string | null;
  parcours: string[];
}

// Parcours publiés du programme choisi ; aucun tant que le programme est inconnu.
export const parcoursDuProgramme = (programmes: ChoixProgramme[], id: string) =>
  programmes.find((p) => p.id === id)?.parcours ?? [];
