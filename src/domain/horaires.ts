import { z } from "zod";
import { coursSchema, groupeSchema } from "@/domain/catalogue";
import { TYPES_REGLE } from "@/domain/regles";

// Horaires d'une session importés par la direction, par-dessus ceux du catalogue.
export const SESSION_ID = z.string().regex(/^[AHE]\d{4}$/);
// Un export HEC de 3 sessions pèse environ 10 Ko : 200 Ko laisse de la marge sans ouvrir la porte aux abus.
export const TAILLE_CSV_MAX = 200_000;

export const sessionImporteeSchema = z.object({
  session_id: SESSION_ID,
  groupes: z.array(groupeSchema),
  importe_le: z.string(),
});

export type SessionImportee = z.infer<typeof sessionImporteeSchema>;

export const csvHorairesSchema = z.object({ csv: z.string().min(1).max(TAILLE_CSV_MAX) });
export const publicationHorairesSchema = csvHorairesSchema.extend({
  sessions: z.array(SESSION_ID).min(1).max(6),
});

// Ce que la direction voit avant de publier.
export interface ApercuSession {
  session_id: string;
  libelle: string;
  nombre_cours: number;
  nombre_groupes: number;
  // Vrai si le catalogue ou un import précédent a déjà des horaires pour cette session : ils seront remplacés.
  remplace: boolean;
}

export interface ApercuHoraires {
  sessions: ApercuSession[];
  // Codes absents du catalogue : leurs horaires sont ignorés.
  codes_inconnus: string[];
  // Cellules dont l'horaire n'a pas pu être lu, avec leur emplacement.
  erreurs: string[];
}

// Horaires officiels extraits de HEC en ligne (data/clean/officiel-ia.json, scripts/collecte/construire_officiel_ia.py).
// Les champs propres à l'extraction (places, séances ponctuelles, dates) s'ajoutent au groupe du catalogue.
const HEURE = z.string().regex(/^\d{2}:\d{2}$/);
const DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const groupeHecSchema = groupeSchema.extend({
  numero_classe: z.string(),
  statut: z.enum(["ouvert", "liste_attente", "ferme"]),
  places: z
    .object({
      restantes: z.number().int(),
      capacite: z.number().int(),
      est_liste_attente: z.boolean(),
    })
    .nullable(),
  // Journées de reprise et séances isolées : datées, jamais placées dans la grille de la semaine.
  seances_ponctuelles: z.array(z.object({ date: DATE, debut: HEURE, fin: HEURE })),
  dates: z.array(DATE),
});

export const horairesHecSchema = z.object({
  source: z.string(),
  extrait_le: DATE,
  sessions: z.array(z.object({ id: SESSION_ID, premiere_seance: DATE, derniere_seance: DATE })),
  // Crédits par code tels qu'affichés par HEC en ligne.
  credits: z.record(z.string(), z.number().positive()),
  groupes: z.array(groupeHecSchema),
});

export type HorairesHec = z.infer<typeof horairesHecSchema>;

// Préalable officiel lu sur hec.ca : proposé à la direction, jamais appliqué tant qu'elle ne l'a pas ajouté.
export const prealableOfficielSchema = z.object({
  cours: z.string(),
  // Phrase telle que publiée.
  texte: z.string(),
  regles: z.array(
    z.object({
      cours: z.string(),
      type: z.enum(TYPES_REGLE),
      requis: z.string(),
      alternatives: z.array(z.string()),
    }),
  ),
  // Pourquoi une partie de la phrase n'a pas pu être convertie ; null si tout l'est.
  raison: z.string().nullable(),
  source: z.string(),
});

// Données officielles des programmes en intelligence d'affaires (scripts/collecte/construire_officiel_ia.py).
export const officielIaSchema = horairesHecSchema.extend({
  // Titres publiés par hec.ca qui corrigent ceux du classeur, par code.
  titres: z.record(z.string(), z.string()),
  cours_ajoutes: z.array(coursSchema),
  equivalences: z.array(z.tuple([z.string(), z.string()])),
  prealables: z.array(prealableOfficielSchema),
});

export type OfficielIa = z.infer<typeof officielIaSchema>;
export type PrealableOfficiel = z.infer<typeof prealableOfficielSchema>;
