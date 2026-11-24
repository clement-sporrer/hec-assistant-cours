import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { CODE_COURS, type FicheCours } from "@/domain/fiche-cours";
import { ficheDuCours } from "@/server/catalogue/descriptions.server";

// La description publique d'un cours, pour la fiche ouverte depuis le calendrier ou la liste.
export const obtenirFicheCours = createServerFn({ method: "GET" })
  .validator((d: unknown) => z.object({ code: z.string().regex(CODE_COURS) }).parse(d))
  .handler(async ({ data }): Promise<FicheCours | null> => ficheDuCours(data.code));
