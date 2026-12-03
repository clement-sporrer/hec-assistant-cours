import { z } from "zod";
import { coursSchema, groupeSchema } from "@/domain/catalogue";
import { TYPES_REGLE } from "@/domain/direction/regles";

// Identifiant de session : saison (A, H, E) et année.
export const SESSION_ID = z.string().regex(/^[AHE]\d{4}$/);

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
  // Posés à la collecte (structurer_hec_enligne_complet.py) : liste d'attente = complet ; capacité entre 5 et 200.
  est_complet: z.boolean(),
  est_mesurable: z.boolean(),
  // Journées de reprise et séances isolées : datées, jamais placées dans la grille de la semaine.
  seances_ponctuelles: z.array(z.object({ date: DATE, debut: HEURE, fin: HEURE })),
  dates: z.array(DATE),
});

const horairesHecSchema = z.object({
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
