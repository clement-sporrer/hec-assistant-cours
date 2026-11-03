import { z } from "zod";

// Contrat du fichier data/clean/catalogue.json produit par scripts/importer_catalogue.py.
// null = valeur inconnue dans la BD source, jamais zéro ni faux.

const HEURE = z.string().regex(/^\d{2}:\d{2}$/);

export const CHEMINEMENTS = ["THESIS", "PROJECT"] as const;
export const cheminementSchema = z.enum(CHEMINEMENTS);
export type Cheminement = z.infer<typeof cheminementSchema>;

export const SAISONS = ["automne", "hiver", "ete"] as const;
export type Saison = (typeof SAISONS)[number];

export const LANGUES = ["fr", "en"] as const;
export const langueSchema = z.enum(LANGUES);
export type Langue = z.infer<typeof langueSchema>;

const seanceSchema = z.object({
  jour_iso: z.number().int().min(1).max(7),
  debut: HEURE.nullable(),
  fin: HEURE.nullable(),
});

export const coursSchema = z.object({
  id: z.string(),
  code: z.string(),
  titre: z.string(),
  type: z.enum(["cours", "memoire", "projet_supervise", "activite_recherche"]),
  credits: z.number().nullable(),
  langue: langueSchema.nullable(),
  categorie: z.string(),
  cheminement: cheminementSchema.nullable(),
  domaine: z.string().nullable(),
  exclu_des_cohortes_des: z.string().nullable(),
  note: z.string().nullable(),
});

export const groupeSchema = z.object({
  id: z.string(),
  cours_id: z.string(),
  session_id: z.string(),
  numero: z.string().nullable(),
  est_provisoire: z.boolean(),
  seances: z.array(seanceSchema),
  // Données officielles seulement (HEC en ligne) : absentes du classeur et des horaires importés en CSV.
  lieu: z.string().nullable().optional(),
  places: z
    .object({
      restantes: z.number().int(),
      capacite: z.number().int(),
      est_liste_attente: z.boolean(),
    })
    .nullable()
    .optional(),
});

const blocSchema = z.object({
  id: z.string(),
  categorie: z.string(),
  cheminement: cheminementSchema.nullable(),
  nom: z.string(),
  credits_min: z.number().nullable(),
  credits_max: z.number().nullable(),
});

export const catalogueSchema = z.object({
  genere_le: z.string(),
  source: z.string(),
  version_programme: z.object({ id: z.string(), annee_reference: z.string() }),
  // Crédits exigés par le programme : au-delà, un cours ne compte plus. null ou absent = inconnu.
  credits_programme: z.number().nullable().optional(),
  sessions: z.array(
    z.object({
      id: z.string(),
      annee: z.number().int(),
      saison: z.enum(SAISONS),
      libelle: z.string(),
    }),
  ),
  cours: z.array(coursSchema),
  equivalences: z.array(z.tuple([z.string(), z.string()])),
  groupes: z.array(groupeSchema),
  blocs: z.array(blocSchema),
  // Cheminements types du programme : ordre conseillé, jamais obligatoire.
  parcours_types: z.array(
    z.object({
      cheminement: cheminementSchema,
      saison_entree: z.enum(SAISONS),
      etapes: z.array(
        z.object({ ordre: z.number().int(), libelle: z.string(), cours_ids: z.array(z.string()) }),
      ),
    }),
  ),
});

export type Catalogue = z.infer<typeof catalogueSchema>;
export type Cours = z.infer<typeof coursSchema>;
export type Groupe = z.infer<typeof groupeSchema>;
export type Seance = z.infer<typeof seanceSchema>;
export type Bloc = z.infer<typeof blocSchema>;

// Dans un programme tiré des pages officielles, chaque bloc a sa propre catégorie (« option_specialisation:finance »)
// pour que ses crédits se comptent à part ; la partie avant le séparateur donne le poids, le libellé et la planification.
export const SEPARATEUR_CATEGORIE = ":";
// Catalogue tiré des pages officielles : ses blocs portent déjà leur propre catégorie.
export const estCatalogueParBlocs = (catalogue: { blocs: { categorie: string }[] }) =>
  catalogue.blocs.some((b) => b.categorie.includes(SEPARATEUR_CATEGORIE));
export const natureCategorie = (categorie: string) => categorie.split(SEPARATEUR_CATEGORIE)[0]!;
