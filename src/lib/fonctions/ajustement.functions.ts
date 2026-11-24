import { createServerFn } from "@tanstack/react-start";
import { demandeAjustementSchema } from "@/domain/etudiant/recommandation";
import { ajusterHoraire, type ResultatAjustement } from "@/server/moteur/ajuster";
import { chargerCatalogueEtRegles } from "@/server/regles/catalogue-et-regles.server";

// Changer le groupe d'un cours dans un horaire proposé : revalidé par le moteur avec les mêmes règles
// que la recherche. Rien n'est gardé ni tracé.
export const ajusterGroupes = createServerFn({ method: "POST" })
  .validator((d: unknown) => demandeAjustementSchema.parse(d))
  .handler(async ({ data }): Promise<ResultatAjustement> => {
    const charge = await chargerCatalogueEtRegles(data.requete.profil);
    if (!charge.estDisponible) return { statut: "refuse", message: charge.raison };
    return ajusterHoraire(charge.catalogue, charge.regles, data);
  });
