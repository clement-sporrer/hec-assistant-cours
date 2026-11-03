import { z } from "zod";
import { LANGUES, langueSchema } from "@/domain/catalogue";

const HEURE = z.string().regex(/^\d{2}:\d{2}$/);

export const NOMBRE_COURS_MIN = 1;
export const NOMBRE_COURS_MAX = 6;
// Cours que l'étudiant veut absolument cette session : jamais plus que le nombre de cours demandé.
export const COURS_IMPOSES_MAX = NOMBRE_COURS_MAX;
// Cours que l'étudiant ne veut pas : de quoi écarter tout le catalogue d'un programme.
export const COURS_EXCLUS_MAX = 60;
// Sujet libre de l'étudiant (« gouvernance des données ») : classe les cours, ne filtre jamais.
export const TEXTE_INTERET_MAX = 120;
export const FAMILLES_CHOISIES_MAX = 20;
export const PRIORITES = ["obligatoires", "interets"] as const;

// indisponible : aucun cours ne peut toucher la plage ; a_eviter : permis, mais moins bien classé et signalé.
export const NIVEAUX_PLAGE = ["indisponible", "a_eviter"] as const;

export const plageSchema = z
  .object({
    jour_iso: z.number().int().min(1).max(7),
    debut: HEURE,
    fin: HEURE,
    niveau: z.enum(NIVEAUX_PLAGE),
  })
  .refine((p) => p.debut < p.fin, "L'heure de début doit précéder l'heure de fin");

export const preferencesSchema = z
  .object({
    nombre_cours: z.object({
      valeur: z.number().int().min(NOMBRE_COURS_MIN).max(NOMBRE_COURS_MAX),
      imperatif: z.boolean(),
    }),
    // Nombre exact de cours obligatoires par scénario ; null = le moteur choisit.
    nombre_obligatoires: z.number().int().min(0).max(NOMBRE_COURS_MAX).nullable(),
    plages_interdites: z.array(plageSchema).max(20),
    // Domaines du catalogue (subject_area) et thèmes plus fins (src/data/etiquettes.ts) : un cours correspond s'il est
    // dans un domaine OU porte un thème choisi. Obligatoire = chaque scénario contient au moins un cours correspondant
    // (ne vaut que pour les domaines et thèmes, jamais pour le texte libre).
    interets: z.object({
      domaines: z.array(z.string().max(100)).max(10),
      etiquettes: z.array(z.string().max(40)).max(20),
      // Sujet en texte libre : le moteur le compare aux descriptions publiques des cours. Il ne rend rien obligatoire.
      texte: z.string().max(TEXTE_INTERET_MAX).optional(),
      // Familles d'intérêts choisies (src/data/familles-interets.ts) : elles classent les cours, n'en écartent aucun.
      familles: z.array(z.string().max(40)).max(FAMILLES_CHOISIES_MAX).optional(),
      imperatif: z.boolean(),
    }),
    // Identifiants de cours à placer dans chaque scénario (une variante linguistique suffit).
    cours_imposes: z.array(z.string().max(20)).max(COURS_IMPOSES_MAX),
    // Cours que l'étudiant ne veut pas suivre : jamais proposés (ni leur variante linguistique).
    cours_exclus: z.array(z.string().max(20)).max(COURS_EXCLUS_MAX),
    // Avancer les obligatoires du parcours, ou laisser les intérêts passer devant.
    priorite: z.enum(PRIORITES),
    // Langues acceptées : un cours dans une langue non cochée n'est jamais proposé.
    langues: z.array(langueSchema).min(1, "Cochez au moins une langue").max(LANGUES.length),
  })
  .refine(
    (p) => p.nombre_obligatoires === null || p.nombre_obligatoires <= p.nombre_cours.valeur,
    "Le nombre d'obligatoires dépasse le nombre de cours",
  )
  .refine(
    (p) => p.cours_imposes.length <= p.nombre_cours.valeur,
    "Plus de cours imposés que de cours demandés",
  )
  .refine(
    (p) => !p.cours_imposes.some((id) => p.cours_exclus.includes(id)),
    "Un même cours ne peut pas être à la fois voulu et écarté",
  );

export type Plage = z.infer<typeof plageSchema>;
export type NiveauPlage = (typeof NIVEAUX_PLAGE)[number];
export type Preferences = z.infer<typeof preferencesSchema>;
export type Priorite = (typeof PRIORITES)[number];

export const preferencesInitiales = (): Preferences => ({
  nombre_cours: { valeur: 3, imperatif: false },
  nombre_obligatoires: null,
  plages_interdites: [],
  interets: { domaines: [], etiquettes: [], familles: [], texte: "", imperatif: false },
  cours_imposes: [],
  cours_exclus: [],
  priorite: "obligatoires",
  langues: [...LANGUES],
});
