import { z } from "zod";
import { groupeSchema } from "@/domain/catalogue";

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
