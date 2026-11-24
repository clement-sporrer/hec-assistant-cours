import { z } from "zod";
import { SECTIONS_DIRECTION, SESSIONS_RELEVEES, VUES_DIRECTION } from "@/data/direction/direction";

const SECTIONS = SECTIONS_DIRECTION.map((s) => s.id) as [
  (typeof SECTIONS_DIRECTION)[number]["id"],
  ...(typeof SECTIONS_DIRECTION)[number]["id"][],
];
const VUES = VUES_DIRECTION.map((v) => v.valeur) as [
  (typeof VUES_DIRECTION)[number]["valeur"],
  ...(typeof VUES_DIRECTION)[number]["valeur"][],
];

// Ce que la direction regarde, gardé dans l'adresse de /direction : un retour arrière ou un rechargement
// rouvre la même section, la même portée et la même session. Une valeur inconnue reprend celle par défaut.
export const porteeDirectionSchema = z.object({
  section: z.enum(SECTIONS).catch(SECTIONS[0]),
  vue: z.enum(VUES).catch("ecole"),
  session: z.enum(SESSIONS_RELEVEES).catch(SESSIONS_RELEVEES[0]),
});

export type PorteeDirection = z.infer<typeof porteeDirectionSchema>;
